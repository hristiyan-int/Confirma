<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Http\Controllers\Api\SseController;

class AuditLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'action',
        'entity_type',
        'entity_id',
        'user_id',
        'user_name',
        'details',
        'ip_address',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /**
     * Get the user that performed the action.
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Log an action.
     *
     * @param string $action
     * @param string $entityType
     * @param int|null $entityId
     * @param int|null $userId
     * @param string|null $userName
     * @param string|null $details
     * @param string|null $ipAddress
     * @return AuditLog
     */
    public static function log(
        string $action,
        string $entityType,
        ?int $entityId = null,
        ?int $userId = null,
        ?string $userName = null,
        ?string $details = null,
        ?string $ipAddress = null
    ): AuditLog {
        $log = self::create([
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'user_id' => $userId,
            'user_name' => $userName,
            'details' => $details,
            'ip_address' => $ipAddress,
        ]);

        // Broadcast SSE event for real-time audit log updates
        SseController::broadcastEvent('audit.created', [
            'id' => $log->id,
            'action' => $log->action,
            'entity_type' => $log->entity_type,
            'entity_id' => $log->entity_id,
            'user_id' => $log->user_id,
            'user_name' => $log->user_name,
            'details' => $log->details,
            'ip_address' => $log->ip_address,
            'created_at' => $log->created_at->toIso8601String(),
        ]);

        return $log;
    }
}
