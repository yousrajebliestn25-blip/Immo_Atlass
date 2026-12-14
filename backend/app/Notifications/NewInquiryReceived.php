<?php

namespace App\Notifications;

use App\Models\Inquiry;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewInquiryReceived extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public Inquiry $inquiry) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $property = $this->inquiry->property;

        return (new MailMessage)
            ->subject("New inquiry — {$property->title}")
            ->greeting("Hello {$notifiable->name},")
            ->line("{$this->inquiry->name} is interested in your listing {$property->reference}.")
            ->line('“'.str($this->inquiry->message)->limit(300).'”')
            ->line("Email: {$this->inquiry->email}".($this->inquiry->phone ? " · Phone: {$this->inquiry->phone}" : ''))
            ->action('Open in dashboard', rtrim(config('app.frontend_url'), '/').'/dashboard/inquiries')
            ->line('Tip: agents who reply within an hour convert up to 3× more leads.');
    }
}
