<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminUserTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected string $token;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create(['username' => 'admin']);
        $this->token = $this->admin->createToken('admin-token')->plainTextToken;
    }

    // ==========================================
    // LIST USERS TESTS
    // ==========================================

    public function test_admin_can_list_all_users(): void
    {
        User::factory()->count(5)->create();

        $response = $this->getJson('/api/admin/users', [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data' => [
                    '*' => ['id', 'username', 'name', 'email', 'created_at', 'updated_at'],
                ],
            ]);

        // 5 new users + 1 admin = 6
        $this->assertCount(6, $response->json('data'));
    }

    public function test_users_are_ordered_by_created_at_descending(): void
    {
        // Make the admin user old
        $this->admin->created_at = now()->subDays(10);
        $this->admin->save();

        $oldUser = User::factory()->create(['username' => 'olduser']);
        $oldUser->created_at = now()->subDays(5);
        $oldUser->save();

        $newUser = User::factory()->create(['username' => 'newuser']);

        $response = $this->getJson('/api/admin/users', [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $data = $response->json('data');
        // newUser should be first (most recent)
        $this->assertEquals('newuser', $data[0]['username']);
        $this->assertEquals('olduser', $data[1]['username']);
        $this->assertEquals('admin', $data[2]['username']);
    }

    public function test_user_passwords_are_not_exposed_in_list(): void
    {
        $response = $this->getJson('/api/admin/users', [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $data = $response->json('data');
        foreach ($data as $user) {
            $this->assertArrayNotHasKey('password', $user);
        }
    }

    // ==========================================
    // GET SINGLE USER TESTS
    // ==========================================

    public function test_admin_can_get_single_user(): void
    {
        $user = User::factory()->create([
            'username' => 'testuser',
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);

        $response = $this->getJson("/api/admin/users/{$user->id}", [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'username' => 'testuser',
                    'name' => 'Test User',
                    'email' => 'test@example.com',
                ],
            ]);
    }

    public function test_get_nonexistent_user_returns_404(): void
    {
        $response = $this->getJson('/api/admin/users/99999', [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(404);
    }

    // ==========================================
    // CREATE USER TESTS
    // ==========================================

    public function test_admin_can_create_user(): void
    {
        $response = $this->postJson('/api/admin/users', [
            'username' => 'newuser',
            'name' => 'New User',
            'email' => 'newuser@example.com',
            'password' => 'Xk9#mP2$vL5@nQ7!',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Потребителят е създаден успешно',
                'data' => [
                    'username' => 'newuser',
                    'name' => 'New User',
                    'email' => 'newuser@example.com',
                ],
            ]);

        $this->assertDatabaseHas('users', [
            'username' => 'newuser',
            'email' => 'newuser@example.com',
        ]);
    }

    public function test_create_user_creates_audit_log(): void
    {
        $this->postJson('/api/admin/users', [
            'username' => 'newuser',
            'name' => 'New User',
            'email' => 'newuser@example.com',
            'password' => 'Xk9#mP2$vL5@nQ7!',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'create',
            'entity_type' => 'User',
            'user_name' => 'admin',
        ]);
    }

    public function test_cannot_create_user_with_duplicate_username(): void
    {
        User::factory()->create(['username' => 'existinguser']);

        $response = $this->postJson('/api/admin/users', [
            'username' => 'existinguser',
            'name' => 'New User',
            'email' => 'new@example.com',
            'password' => 'Xk9#mP2$vL5@nQ7!',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('username');
    }

    public function test_cannot_create_user_with_duplicate_email(): void
    {
        User::factory()->create(['email' => 'existing@example.com']);

        $response = $this->postJson('/api/admin/users', [
            'username' => 'newuser',
            'name' => 'New User',
            'email' => 'existing@example.com',
            'password' => 'Xk9#mP2$vL5@nQ7!',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }

    public function test_cannot_create_user_without_required_fields(): void
    {
        $response = $this->postJson('/api/admin/users', [], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['username', 'name', 'email', 'password']);
    }

    // ==========================================
    // PASSWORD VALIDATION TESTS
    // ==========================================

    public function test_cannot_create_user_with_short_password(): void
    {
        $response = $this->postJson('/api/admin/users', [
            'username' => 'newuser',
            'name' => 'New User',
            'email' => 'new@example.com',
            'password' => 'Short1!',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    public function test_cannot_create_user_with_password_without_uppercase(): void
    {
        $response = $this->postJson('/api/admin/users', [
            'username' => 'newuser',
            'name' => 'New User',
            'email' => 'new@example.com',
            'password' => 'securepass123!',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    public function test_cannot_create_user_with_password_without_lowercase(): void
    {
        $response = $this->postJson('/api/admin/users', [
            'username' => 'newuser',
            'name' => 'New User',
            'email' => 'new@example.com',
            'password' => 'SECUREPASS123!',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    public function test_cannot_create_user_with_password_without_number(): void
    {
        $response = $this->postJson('/api/admin/users', [
            'username' => 'newuser',
            'name' => 'New User',
            'email' => 'new@example.com',
            'password' => 'SecurePass!',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    public function test_cannot_create_user_with_password_without_symbol(): void
    {
        $response = $this->postJson('/api/admin/users', [
            'username' => 'newuser',
            'name' => 'New User',
            'email' => 'new@example.com',
            'password' => 'SecurePass123',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    public function test_password_is_hashed_when_creating_user(): void
    {
        $this->postJson('/api/admin/users', [
            'username' => 'newuser',
            'name' => 'New User',
            'email' => 'new@example.com',
            'password' => 'Xk9#mP2$vL5@nQ7!',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $user = User::where('username', 'newuser')->first();
        $this->assertNotEquals('Xk9#mP2$vL5@nQ7!', $user->password);
        $this->assertTrue(Hash::check('Xk9#mP2$vL5@nQ7!', $user->password));
    }

    // ==========================================
    // UPDATE USER TESTS
    // ==========================================

    public function test_admin_can_update_user_username(): void
    {
        $user = User::factory()->create(['username' => 'oldusername']);

        $response = $this->putJson("/api/admin/users/{$user->id}", [
            'username' => 'newusername',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'username' => 'newusername',
                ],
            ]);
    }

    public function test_admin_can_update_user_name(): void
    {
        $user = User::factory()->create(['name' => 'Old Name']);

        $response = $this->putJson("/api/admin/users/{$user->id}", [
            'name' => 'New Name',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'data' => ['name' => 'New Name'],
            ]);
    }

    public function test_admin_can_update_user_email(): void
    {
        $user = User::factory()->create(['email' => 'old@example.com']);

        $response = $this->putJson("/api/admin/users/{$user->id}", [
            'email' => 'new@example.com',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'data' => ['email' => 'new@example.com'],
            ]);
    }

    public function test_admin_can_update_user_password(): void
    {
        $user = User::factory()->create();
        $oldPasswordHash = $user->password;

        $response = $this->putJson("/api/admin/users/{$user->id}", [
            'password' => 'Yk8#nQ3$wM6@pR9!',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200);

        $user->refresh();
        $this->assertNotEquals($oldPasswordHash, $user->password);
        $this->assertTrue(Hash::check('Yk8#nQ3$wM6@pR9!', $user->password));
    }

    public function test_update_user_creates_audit_log(): void
    {
        $user = User::factory()->create(['username' => 'testuser']);

        $this->putJson("/api/admin/users/{$user->id}", [
            'name' => 'Updated Name',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'update',
            'entity_type' => 'User',
            'entity_id' => $user->id,
            'user_name' => 'admin',
        ]);
    }

    public function test_cannot_update_user_with_taken_username(): void
    {
        User::factory()->create(['username' => 'takenusername']);
        $user = User::factory()->create(['username' => 'myusername']);

        $response = $this->putJson("/api/admin/users/{$user->id}", [
            'username' => 'takenusername',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('username');
    }

    public function test_cannot_update_user_with_taken_email(): void
    {
        User::factory()->create(['email' => 'taken@example.com']);
        $user = User::factory()->create(['email' => 'my@example.com']);

        $response = $this->putJson("/api/admin/users/{$user->id}", [
            'email' => 'taken@example.com',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }

    public function test_can_update_user_keeping_same_username(): void
    {
        $user = User::factory()->create(['username' => 'myusername']);

        $response = $this->putJson("/api/admin/users/{$user->id}", [
            'username' => 'myusername',
            'name' => 'Updated Name',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200);
    }

    public function test_update_nonexistent_user_returns_404(): void
    {
        $response = $this->putJson('/api/admin/users/99999', [
            'name' => 'Test',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(404);
    }

    // ==========================================
    // DELETE USER TESTS
    // ==========================================

    public function test_admin_can_delete_user(): void
    {
        $user = User::factory()->create();

        $response = $this->deleteJson("/api/admin/users/{$user->id}", [], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Потребителят е изтрит успешно',
            ]);

        $this->assertDatabaseMissing('users', ['id' => $user->id]);
    }

    public function test_delete_user_creates_audit_log(): void
    {
        $user = User::factory()->create(['username' => 'deleteduser']);

        $this->deleteJson("/api/admin/users/{$user->id}", [], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'delete',
            'entity_type' => 'User',
            'entity_id' => $user->id,
            'user_name' => 'admin',
        ]);
    }

    public function test_admin_cannot_delete_own_account(): void
    {
        $response = $this->deleteJson("/api/admin/users/{$this->admin->id}", [], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(403)
            ->assertJson([
                'success' => false,
                'message' => 'Не можете да изтриете собствения си акаунт',
            ]);

        $this->assertDatabaseHas('users', ['id' => $this->admin->id]);
    }

    public function test_deleting_user_revokes_their_tokens(): void
    {
        $user = User::factory()->create();
        $user->createToken('api-key-1');
        $user->createToken('api-key-2');

        $this->assertEquals(2, $user->tokens()->count());

        $this->deleteJson("/api/admin/users/{$user->id}", [], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $this->assertDatabaseMissing('personal_access_tokens', [
            'tokenable_id' => $user->id,
        ]);
    }

    public function test_delete_nonexistent_user_returns_404(): void
    {
        $response = $this->deleteJson('/api/admin/users/99999', [], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(404);
    }

    // ==========================================
    // EMAIL VALIDATION TESTS
    // ==========================================

    public function test_cannot_create_user_with_invalid_email(): void
    {
        $response = $this->postJson('/api/admin/users', [
            'username' => 'newuser',
            'name' => 'New User',
            'email' => 'not-an-email',
            'password' => 'SecurePass123!',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }

    public function test_cannot_update_user_with_invalid_email(): void
    {
        $user = User::factory()->create();

        $response = $this->putJson("/api/admin/users/{$user->id}", [
            'email' => 'not-an-email',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }
}
