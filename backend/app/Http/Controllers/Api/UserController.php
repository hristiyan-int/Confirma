<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\AuditLog;
use App\Http\Controllers\Api\SseController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class UserController extends Controller
{
    /**
     * Display a listing of users.
     *
     * @return \Illuminate\Http\JsonResponse
     */
    public function index()
    {
        $users = User::orderBy('created_at', 'desc')->get();

        return response()->json([
            'success' => true,
            'data' => $users->map(function ($user) {
                return [
                    'id' => $user->id,
                    'username' => $user->username,
                    'name' => $user->name,
                    'email' => $user->email,
                    'created_at' => $user->created_at->toIso8601String(),
                    'updated_at' => $user->updated_at->toIso8601String(),
                ];
            }),
        ]);
    }

    /**
     * Store a newly created user.
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'username' => 'required|string|max:255|unique:users',
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users',
            'password' => [
                'required',
                'string',
                Password::min(8)
                    ->mixedCase()
                    ->numbers()
                    ->symbols()
                    ->uncompromised(),
            ],
        ]);

        $user = User::create([
            'username' => $validated['username'],
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
        ]);

        // Log the create action
        AuditLog::log(
            'create',
            'User',
            $user->id,
            $request->user()->id,
            $request->user()->username,
            "Създаден потребител: {$user->username}",
            $request->ip()
        );

        // Broadcast SSE event
        SseController::broadcastEvent('user.created', [
            'id' => $user->id,
            'username' => $user->username,
            'name' => $user->name,
            'email' => $user->email,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Потребителят е създаден успешно',
            'data' => [
                'id' => $user->id,
                'username' => $user->username,
                'name' => $user->name,
                'email' => $user->email,
                'created_at' => $user->created_at->toIso8601String(),
                'updated_at' => $user->updated_at->toIso8601String(),
            ],
        ], 201);
    }

    /**
     * Display the specified user.
     *
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function show($id)
    {
        $user = User::findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $user->id,
                'username' => $user->username,
                'name' => $user->name,
                'email' => $user->email,
                'created_at' => $user->created_at->toIso8601String(),
                'updated_at' => $user->updated_at->toIso8601String(),
            ],
        ]);
    }

    /**
     * Update the specified user.
     *
     * @param Request $request
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'username' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('users')->ignore($user->id),
            ],
            'name' => 'nullable|string|max:255',
            'email' => [
                'nullable',
                'email',
                'max:255',
                Rule::unique('users')->ignore($user->id),
            ],
            'password' => [
                'nullable',
                'string',
                Password::min(8)
                    ->mixedCase()
                    ->numbers()
                    ->symbols()
                    ->uncompromised(),
            ],
        ]);

        $updateData = [
            'username' => $validated['username'] ?? $user->username,
            'name' => array_key_exists('name', $validated) ? $validated['name'] : $user->name,
            'email' => array_key_exists('email', $validated) ? $validated['email'] : $user->email,
        ];

        if (!empty($validated['password'])) {
            $updateData['password'] = Hash::make($validated['password']);
        }

        $user->update($updateData);

        // Log the update action
        AuditLog::log(
            'update',
            'User',
            $user->id,
            $request->user()->id,
            $request->user()->username,
            "Обновен потребител: {$user->username}",
            $request->ip()
        );

        // Broadcast SSE event
        SseController::broadcastEvent('user.updated', [
            'id' => $user->id,
            'username' => $user->username,
            'name' => $user->name,
            'email' => $user->email,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Потребителят е обновен успешно',
            'data' => [
                'id' => $user->id,
                'username' => $user->username,
                'name' => $user->name,
                'email' => $user->email,
                'created_at' => $user->created_at->toIso8601String(),
                'updated_at' => $user->updated_at->toIso8601String(),
            ],
        ]);
    }

    /**
     * Remove the specified user.
     *
     * @param Request $request
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function destroy(Request $request, $id)
    {
        $user = User::findOrFail($id);

        // Prevent deleting the currently logged-in user
        if ($request->user()->id === $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Не можете да изтриете собствения си акаунт',
            ], 403);
        }

        // Revoke all tokens for the user being deleted
        $user->tokens()->delete();

        $deletedUsername = $user->username;
        $deletedUserId = $user->id;

        $user->delete();

        // Log the delete action
        AuditLog::log(
            'delete',
            'User',
            $deletedUserId,
            $request->user()->id,
            $request->user()->username,
            "Изтрит потребител: {$deletedUsername}",
            $request->ip()
        );

        // Broadcast SSE event
        SseController::broadcastEvent('user.deleted', [
            'id' => $deletedUserId,
            'username' => $deletedUsername,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Потребителят е изтрит успешно',
        ]);
    }
}
