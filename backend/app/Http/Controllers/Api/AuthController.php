<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\LoginRequest;
use App\Models\User;
use App\Models\AuditLog;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    /**
     * Admin login
     *
     * @param LoginRequest $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function login(LoginRequest $request)
    {
        // Validation is handled by LoginRequest
        $user = User::where('username', $request->username)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'username' => ['Предоставените данни за вход са невалидни.'],
            ]);
        }

        // Create token
        $token = $user->createToken('admin-token')->plainTextToken;

        // Log the login action
        AuditLog::log(
            'login',
            'User',
            $user->id,
            $user->id,
            $user->username,
            'User logged in',
            $request->ip()
        );

        return response()->json([
            'success' => true,
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'username' => $user->username,
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);
    }

    /**
     * Admin logout
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function logout(Request $request)
    {
        $user = $request->user();

        // Log the logout action
        AuditLog::log(
            'logout',
            'User',
            $user->id,
            $user->id,
            $user->username,
            'User logged out',
            $request->ip()
        );

        // Revoke current token
        $user->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Успешно излязохте от профила',
        ]);
    }

    /**
     * Get all API keys for the current user
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function getApiKeys(Request $request)
    {
        $user = $request->user();

        $tokens = $user->tokens()
            ->where('name', 'like', 'api-key-%')
            ->get()
            ->map(function ($token) {
                return [
                    'id' => $token->id,
                    'name' => $token->name,
                    'created_at' => $token->created_at,
                    'last_used_at' => $token->last_used_at,
                    // Show only last 8 characters of token for identification
                    'token_preview' => '...' . substr($token->token, -8),
                ];
            });

        return response()->json([
            'success' => true,
            'data' => $tokens,
        ]);
    }

    /**
     * Create a new API key
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function createApiKey(Request $request)
    {
        $request->validate([
            'name' => 'nullable|string|max:255',
        ]);

        $user = $request->user();

        // Generate a unique name for the API key
        $keyName = $request->name
            ? 'api-key-' . Str::slug($request->name)
            : 'api-key-' . Str::random(8);

        // Create the token with no expiration
        $token = $user->createToken($keyName);

        // Log the action
        AuditLog::log(
            'create',
            'ApiKey',
            $token->accessToken->id,
            $user->id,
            $user->username,
            "Създаден API ключ: {$keyName}",
            $request->ip()
        );

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $token->accessToken->id,
                'name' => $keyName,
                'token' => $token->plainTextToken,
                'created_at' => $token->accessToken->created_at,
            ],
            'message' => 'API ключът е създаден успешно. Копирайте токена сега - няма да можете да го видите отново!',
        ]);
    }

    /**
     * Revoke an API key
     *
     * @param Request $request
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function revokeApiKey(Request $request, $id)
    {
        $user = $request->user();

        $token = $user->tokens()->find($id);

        if (!$token) {
            return response()->json([
                'success' => false,
                'message' => 'API ключът не е намерен',
            ], 404);
        }

        // Don't allow revoking the current session token
        if ($token->id === $user->currentAccessToken()->id) {
            return response()->json([
                'success' => false,
                'message' => 'Не може да отмените текущия токен на сесията',
            ], 400);
        }

        $tokenName = $token->name;
        $token->delete();

        // Log the action
        AuditLog::log(
            'delete',
            'ApiKey',
            $id,
            $user->id,
            $user->username,
            "Отменен API ключ: {$tokenName}",
            $request->ip()
        );

        return response()->json([
            'success' => true,
            'message' => 'API ключът е отменен успешно',
        ]);
    }
}
