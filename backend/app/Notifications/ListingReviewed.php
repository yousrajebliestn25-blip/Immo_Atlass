<?php

namespace App\Notifications;

use App\Enums\ModerationStatus;
use App\Models\Property;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ListingReviewed extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public Property $property) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $frontend = rtrim(config('app.frontend_url'), '/');
        $approved = $this->property->moderation_status === ModerationStatus::Approved;

        $mail = (new MailMessage)
            ->subject($approved ? 'Your listing is live' : 'Your listing needs changes')
            ->greeting("Hello {$notifiable->name},");

        return $approved
            ? $mail->line("“{$this->property->title}” has been approved and is now visible to buyers.")
                ->action('View listing', "{$frontend}/properties/{$this->property->slug}")
            : $mail->line("“{$this->property->title}” was not approved for the following reason:")
                ->line($this->property->rejection_reason)
                ->action('Edit listing', "{$frontend}/dashboard/listings/{$this->property->id}/edit");
    }
}
