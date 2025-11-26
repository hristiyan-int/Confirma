<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\AuditLog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminAuthTest extends TestCase
{
    use RefreshDatabase;

    // ==========================================
    // LOGIN TESTS
    // ==========================================

    public function test_admin_can_login_with_valid_credentials(): void
    {
        $user = User::factory()->create([
            'username' => 'admin',
            'password' => Hash::make('Zj7#kL4$rN8@mT2!'),
        ]);

        $response = $this->postJson('/api/admin/login', [
            'username' => 'admin',
            'password' => 'Zj7#kL4$rN8@mT2!',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'token',
                'user' => ['id', 'username', 'name', 'email'],
            ])
            ->assertJson([
                'success' => true,
                'user' => [
                    'username' => 'admin',
                ],
            ]);
    }

    public function test_login_creates_audit_log(): void
    {
        $user = User::factory()->create([
            'username' => 'admin',
            'password' => Hash::make('Zj7#kL4$rN8@mT2!'),
        ]);

        $this->postJson('/api/admin/login', [
            'username' => 'admin',
            'password' => 'Zj7#kL4$rN8@mT2!',
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'login',
            'entity_type' => 'User',
            'entity_id' => $user->id,
            'user_name' => 'admin',
        ]);
    }

    public function test_cannot_login_with_wrong_password(): void
    {
        User::factory()->create([
            'username' => 'admin',
            'password' => Hash::make('Zj7#kL4$rN8@mT2!'),
        ]);

        $response = $this->postJson('/api/admin/login', [
            'username' => 'admin',
            'password' => 'WrongPassword123!',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('username');
    }

    public function test_cannot_login_with_nonexistent_username(): void
    {
        $response = $this->postJson('/api/admin/login', [
            'username' => 'nonexistent',
            'password' => 'SomePassword123!',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('username');
    }

    public function test_cannot_login_without_username(): void
    {
        $response = $this->postJson('/api/admin/login', [
            'password' => 'SomePassword123!',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('username');
    }

    public function test_cannot_login_without_password(): void
    {
        User::factory()->create(['username' => 'admin']);

        $response = $this->postJson('/api/admin/login', [
            'username' => 'admin',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    // ==========================================
    // LOGOUT TESTS
    // ==========================================

    public function test_admin_can_logout(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('admin-token')->plainTextToken;

        $response = $this->postJson('/api/admin/logout', [], [
            'Authorization' => "Bearer {$token}",
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Успешно излязохте от профила',
            ]);
    }

    public function test_logout_creates_audit_log(): void
    {
        $user = User::factory()->create(['username' => 'admin']);
        $token = $user->createToken('admin-token')->plainTextToken;

        $this->postJson('/api/admin/logout', [], [
            'Authorization' => "Bearer {$token}",
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'logout',
            'entity_type' => 'User',
            'user_name' => 'admin',
        ]);
    }

    public function test_logout_revokes_current_token(): void
    {
        $user = User::factory()->create();
        $tokenObj = $user->createToken('admin-token');
        $token = $tokenObj->plainTextToken;

        // Verify the token exists in database
        $this->assertDatabaseHas('personal_access_tokens', [
            'id' => $tokenObj->accessToken->id,
        ]);

        // Logout
        $this->postJson('/api/admin/logout', [], [
            'Authorization' => "Bearer {$token}",
        ])->assertStatus(200);

        // Verify the token has been deleted from database
        $this->assertDatabaseMissing('personal_access_tokens', [
            'id' => $tokenObj->accessToken->id,
        ]);
    }

    public function test_cannot_logout_without_authentication(): void
    {
        $response = $this->postJson('/api/admin/logout');

        $response->assertStatus(401);
    }

    // ==========================================
    // API KEY MANAGEMENT TESTS
    // ==========================================

    public function test_admin_can_create_api_key(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('admin-token')->plainTextToken;

        $response = $this->postJson('/api/admin/api-keys', [
            'name' => 'My Integration',
        ], [
            'Authorization' => "Bearer {$token}",
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data' => ['id', 'name', 'token', 'created_at'],
                'message',
            ])
            ->assertJson([
                'success' => true,
            ]);

        // Verify the token contains the api-key prefix
        $this->assertStringContainsString('api-key-', $response->json('data.name'));
    }

    public function test_admin_can_create_api_key_without_name(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('admin-token')->plainTextToken;

        $response = $this->postJson('/api/admin/api-keys', [], [
            'Authorization' => "Bearer {$token}",
        ]);

        $response->assertStatus(200)
            ->assertJson(['success' => true]);

        // Verify a random name was generated
        $this->assertStringContainsString('api-key-', $response->json('data.name'));
    }

    public function test_creating_api_key_creates_audit_log(): void
    {
        $user = User::factory()->create(['username' => 'admin']);
        $token = $user->createToken('admin-token')->plainTextToken;

        $this->postJson('/api/admin/api-keys', [
            'name' => 'Test Key',
        ], [
            'Authorization' => "Bearer {$token}",
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'create',
            'entity_type' => 'ApiKey',
            'user_name' => 'admin',
        ]);
    }

    public function test_admin_can_list_api_keys(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('admin-token')->plainTextToken;

        // Create some API keys
        $user->createToken('api-key-integration1');
        $user->createToken('api-key-integration2');

        $response = $this->getJson('/api/admin/api-keys', [
            'Authorization' => "Bearer {$token}",
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data' => [
                    '*' => ['id', 'name', 'created_at', 'last_used_at', 'token_preview'],
                ],
            ]);

        // Should have 2 API keys (not counting the admin-token)
        $this->assertCount(2, $response->json('data'));
    }

    public function test_api_key_list_only_shows_api_keys_not_session_tokens(): void
    {
        $user = User::factory()->create();
        $sessionToken = $user->createToken('admin-token')->plainTextToken;
        $user->createToken('api-key-test');

        $response = $this->getJson('/api/admin/api-keys', [
            'Authorization' => "Bearer {$sessionToken}",
        ]);

        // Should only show 1 API key (not the admin-token)
        $this->assertCount(1, $response->json('data'));
    }

    public function test_admin_can_revoke_api_key(): void
    {
        $user = User::factory()->create();
        $sessionToken = $user->createToken('admin-token')->plainTextToken;
        $apiKey = $user->createToken('api-key-test');

        $response = $this->deleteJson("/api/admin/api-keys/{$apiKey->accessToken->id}", [], [
            'Authorization' => "Bearer {$sessionToken}",
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'API ключът е отменен успешно',
            ]);

        // Verify token is deleted
        $this->assertDatabaseMissing('personal_access_tokens', [
            'id' => $apiKey->accessToken->id,
        ]);
    }

    public function test_revoking_api_key_creates_audit_log(): void
    {
        $user = User::factory()->create(['username' => 'admin']);
        $sessionToken = $user->createToken('admin-token')->plainTextToken;
        $apiKey = $user->createToken('api-key-test');

        $this->deleteJson("/api/admin/api-keys/{$apiKey->accessToken->id}", [], [
            'Authorization' => "Bearer {$sessionToken}",
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'delete',
            'entity_type' => 'ApiKey',
            'user_name' => 'admin',
        ]);
    }

    public function test_cannot_revoke_current_session_token(): void
    {
        $user = User::factory()->create();
        $sessionTokenObj = $user->createToken('admin-token');
        $sessionToken = $sessionTokenObj->plainTextToken;

        $response = $this->deleteJson("/api/admin/api-keys/{$sessionTokenObj->accessToken->id}", [], [
            'Authorization' => "Bearer {$sessionToken}",
        ]);

        $response->assertStatus(400)
            ->assertJson([
                'success' => false,
                'message' => 'Не може да отмените текущия токен на сесията',
            ]);
    }

    public function test_cannot_revoke_nonexistent_api_key(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('admin-token')->plainTextToken;

        $response = $this->deleteJson('/api/admin/api-keys/99999', [], [
            'Authorization' => "Bearer {$token}",
        ]);

        $response->assertStatus(404);
    }

    public function test_cannot_revoke_another_users_api_key(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();

        $user1Token = $user1->createToken('admin-token')->plainTextToken;
        $user2ApiKey = $user2->createToken('api-key-test');

        $response = $this->deleteJson("/api/admin/api-keys/{$user2ApiKey->accessToken->id}", [], [
            'Authorization' => "Bearer {$user1Token}",
        ]);

        $response->assertStatus(404);
    }

    // ==========================================
    // PROTECTED ROUTE ACCESS TESTS
    // ==========================================

    public function test_cannot_access_protected_routes_without_token(): void
    {
        $response = $this->getJson('/api/admin/bookings');
        $response->assertStatus(401);

        $response = $this->getJson('/api/admin/users');
        $response->assertStatus(401);

        $response = $this->getJson('/api/admin/blocked-slots');
        $response->assertStatus(401);

        $response = $this->getJson('/api/admin/audit-logs');
        $response->assertStatus(401);
    }

    public function test_can_access_protected_routes_with_valid_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('admin-token')->plainTextToken;

        $response = $this->getJson('/api/admin/bookings', [
            'Authorization' => "Bearer {$token}",
        ]);
        $response->assertStatus(200);

        $response = $this->getJson('/api/admin/users', [
            'Authorization' => "Bearer {$token}",
        ]);
        $response->assertStatus(200);
    }

    public function test_cannot_access_protected_routes_with_invalid_token(): void
    {
        $response = $this->getJson('/api/admin/bookings', [
            'Authorization' => 'Bearer invalid-token',
        ]);

        $response->assertStatus(401);
    }

    public function test_api_key_can_be_used_for_authentication(): void
    {
        $user = User::factory()->create();
        $apiKey = $user->createToken('api-key-integration')->plainTextToken;

        $response = $this->getJson('/api/admin/bookings', [
            'Authorization' => "Bearer {$apiKey}",
        ]);

        $response->assertStatus(200);
    }

    public function test_api_key_updates_last_used_at(): void
    {
        $user = User::factory()->create();
        $apiKeyObj = $user->createToken('api-key-integration');
        $apiKey = $apiKeyObj->plainTextToken;

        $this->assertNull($apiKeyObj->accessToken->fresh()->last_used_at);

        $this->getJson('/api/admin/bookings', [
            'Authorization' => "Bearer {$apiKey}",
        ]);

        $this->assertNotNull($apiKeyObj->accessToken->fresh()->last_used_at);
    }
}
