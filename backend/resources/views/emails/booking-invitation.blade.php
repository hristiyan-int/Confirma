<!DOCTYPE html>
<html lang="bg">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Покана за среща</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f5f7fa;
            margin: 0;
            padding: 0;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .card {
            background: #ffffff;
            border-radius: 16px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
            overflow: hidden;
        }
        .header {
            background: linear-gradient(135deg, #5B9FED 0%, #4A8FDC 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }
        .header h1 {
            margin: 0;
            font-size: 24px;
            font-weight: 600;
        }
        .header p {
            margin: 10px 0 0;
            opacity: 0.9;
            font-size: 14px;
        }
        .content {
            padding: 30px;
        }
        .greeting {
            font-size: 18px;
            color: #2d5a87;
            margin-bottom: 20px;
        }
        .details-box {
            background: #f8fafc;
            border-radius: 12px;
            padding: 20px;
            margin: 20px 0;
            border-left: 4px solid #5B9FED;
        }
        .detail-row {
            display: flex;
            margin-bottom: 12px;
        }
        .detail-row:last-child {
            margin-bottom: 0;
        }
        .detail-label {
            color: #64748b;
            font-size: 14px;
            min-width: 100px;
        }
        .detail-value {
            color: #1e293b;
            font-weight: 600;
            font-size: 14px;
        }
        .time-highlight {
            background: linear-gradient(135deg, #5B9FED 0%, #4A8FDC 100%);
            color: white;
            padding: 15px 25px;
            border-radius: 10px;
            text-align: center;
            margin: 20px 0;
        }
        .time-highlight .time {
            font-size: 28px;
            font-weight: 700;
            letter-spacing: 1px;
        }
        .time-highlight .date {
            font-size: 14px;
            opacity: 0.9;
            margin-top: 5px;
        }
        .message {
            color: #475569;
            font-size: 15px;
            line-height: 1.7;
        }
        .footer {
            background: #f8fafc;
            padding: 20px 30px;
            text-align: center;
            border-top: 1px solid #e2e8f0;
        }
        .footer p {
            margin: 0;
            color: #94a3b8;
            font-size: 13px;
        }
        .footer .brand {
            color: #5B9FED;
            font-weight: 600;
        }
        .icon {
            display: inline-block;
            width: 20px;
            text-align: center;
            margin-right: 8px;
        }
        .calendar-buttons {
            margin: 25px 0;
            text-align: center;
        }
        .calendar-btn {
            display: inline-block;
            padding: 12px 24px;
            border-radius: 8px;
            text-decoration: none;
            font-weight: 600;
            font-size: 14px;
            margin: 5px;
        }
        .google-btn {
            background: #4285f4;
            color: white;
        }
        .google-btn:hover {
            background: #3367d6;
        }
        .ics-note {
            background: #f0f9ff;
            border: 1px solid #bae6fd;
            border-radius: 8px;
            padding: 12px 16px;
            margin: 20px 0;
            font-size: 13px;
            color: #0369a1;
            text-align: center;
        }
        .ics-note strong {
            color: #0c4a6e;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="card">
            <div class="header">
                <h1>Покана за среща</h1>
                <p>Резервация в конферентна зала</p>
            </div>

            <div class="content">
                <p class="greeting">Здравейте,</p>

                <p class="message">
                    Получихте покана за среща от <strong>{{ $organizerName }}</strong>.
                </p>

                <div class="time-highlight">
                    <div class="time">{{ $startTime }} - {{ $endTime }}</div>
                    <div class="date">{{ $date }}</div>
                </div>

                <div class="details-box">
                    <div class="detail-row">
                        <span class="detail-label"><span class="icon">👤</span>Организатор:</span>
                        <span class="detail-value">{{ $organizerName }}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label"><span class="icon">📅</span>Дата:</span>
                        <span class="detail-value">{{ $date }}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label"><span class="icon">🕐</span>Начало:</span>
                        <span class="detail-value">{{ $startTime }}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label"><span class="icon">🕑</span>Край:</span>
                        <span class="detail-value">{{ $endTime }}</span>
                    </div>
                    @if($duration)
                    <div class="detail-row">
                        <span class="detail-label"><span class="icon">⏱️</span>Времетраене:</span>
                        <span class="detail-value">{{ $duration }}</span>
                    </div>
                    @endif
                </div>

                <div class="calendar-buttons">
                    <a href="{{ $googleCalendarUrl }}" class="calendar-btn google-btn" target="_blank">
                        📅 Добави в Google Calendar
                    </a>
                </div>

                <div class="ics-note">
                    <strong>💡 Съвет:</strong> Към този имейл е прикачен файл <strong>invite.ics</strong> -
                    отворете го, за да добавите срещата директно в календара си (Outlook, Apple Calendar и др.)
                </div>

                <p class="message">
                    Ако имате въпроси, свържете се с организатора.
                </p>
            </div>

            <div class="footer">
                <p>Изпратено от <span class="brand">Confirma</span> - Система за резервации</p>
            </div>
        </div>
    </div>
</body>
</html>
