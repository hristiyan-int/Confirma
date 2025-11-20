<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\BlockedSlot;
use App\Http\Resources\BlockedSlotResource;
use Carbon\Carbon;

class BlockedSlotController extends Controller
{
    /**
     * Display a listing of blocked slots
     *
     * @return \Illuminate\Http\JsonResponse
     */
    public function index()
    {
        $blockedSlots = BlockedSlot::orderBy('date', 'desc')
            ->orderBy('start_time', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'blocked_slots' => BlockedSlotResource::collection($blockedSlots),
        ]);
    }

    /**
     * Show the form for creating a new blocked slot (not used in API)
     *
     * @return \Illuminate\Http\JsonResponse
     */
    public function create()
    {
        return response()->json([
            'success' => true,
            'message' => 'Use POST /api/admin/blocked-slots to create a blocked slot',
        ]);
    }

    /**
     * Store a newly created blocked slot
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function store(Request $request)
    {
        $request->validate([
            'date' => 'required|date_format:Y-m-d',
            'start_time' => 'required|date_format:H:i',
            'end_time' => 'required|date_format:H:i|after:start_time',
            'reason' => 'nullable|string|max:500',
        ]);

        $blockedSlot = BlockedSlot::create([
            'date' => $request->date,
            'start_time' => $request->start_time,
            'end_time' => $request->end_time,
            'reason' => $request->reason,
        ]);

        return response()->json([
            'success' => true,
            'blocked_slot' => new BlockedSlotResource($blockedSlot),
        ], 201);
    }

    /**
     * Display the specified blocked slot
     *
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function show($id)
    {
        $blockedSlot = BlockedSlot::find($id);

        if (!$blockedSlot) {
            return response()->json([
                'success' => false,
                'message' => 'Blocked slot not found',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'blocked_slot' => new BlockedSlotResource($blockedSlot),
        ]);
    }

    /**
     * Show the form for editing (not used in API)
     *
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function edit($id)
    {
        return response()->json([
            'success' => true,
            'message' => 'Use PUT /api/admin/blocked-slots/{id} to update a blocked slot',
        ]);
    }

    /**
     * Update the specified blocked slot
     *
     * @param Request $request
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function update(Request $request, $id)
    {
        $blockedSlot = BlockedSlot::find($id);

        if (!$blockedSlot) {
            return response()->json([
                'success' => false,
                'message' => 'Blocked slot not found',
            ], 404);
        }

        $request->validate([
            'date' => 'sometimes|date_format:Y-m-d',
            'start_time' => 'sometimes|date_format:H:i',
            'end_time' => 'sometimes|date_format:H:i',
            'reason' => 'nullable|string|max:500',
        ]);

        if ($request->has('date')) {
            $blockedSlot->date = $request->date;
        }

        if ($request->has('start_time')) {
            $blockedSlot->start_time = $request->start_time;
        }

        if ($request->has('end_time')) {
            $blockedSlot->end_time = $request->end_time;
        }

        if ($request->has('reason')) {
            $blockedSlot->reason = $request->reason;
        }

        $blockedSlot->save();

        return response()->json([
            'success' => true,
            'blocked_slot' => new BlockedSlotResource($blockedSlot),
        ]);
    }

    /**
     * Remove the specified blocked slot
     *
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function destroy($id)
    {
        $blockedSlot = BlockedSlot::find($id);

        if (!$blockedSlot) {
            return response()->json([
                'success' => false,
                'message' => 'Blocked slot not found',
            ], 404);
        }

        $blockedSlot->delete();

        return response()->json([
            'success' => true,
            'message' => 'Blocked slot deleted successfully',
        ]);
    }
}
