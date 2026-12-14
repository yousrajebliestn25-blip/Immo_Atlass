<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use App\Enums\InquiryChannel;
use App\Enums\InquiryStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Inquiry extends Model
{
    use HasTranslations;

    protected $fillable = [
        'translations',
        'property_id', 'sender_id', 'recipient_id', 'name', 'email', 'phone',
        'message', 'channel', 'status', 'read_at', 'ip_address',
    ];

    protected function casts(): array
    {
        return [
            'channel' => InquiryChannel::class,
            'status' => InquiryStatus::class,
            'read_at' => 'datetime',
        ];
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class)->withTrashed();
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }

    public function recipient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recipient_id');
    }

    public function markAsRead(): void
    {
        if ($this->read_at === null) {
            $this->forceFill(['read_at' => now()])->save();
        }
    }

    public function updateStatus(InquiryStatus $status): void
    {
        $this->update(['status' => $status]);
    }
}
