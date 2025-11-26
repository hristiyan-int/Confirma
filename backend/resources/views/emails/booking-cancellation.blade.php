<!DOCTYPE html>
<html lang="bg">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Отменена среща</title>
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
            background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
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
            background: #fef2f2;
            border-radius: 12px;
            padding: 20px;
            margin: 20px 0;
            border-left: 4px solid #ef4444;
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
            background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
            color: white;
            padding: 15px 25px;
            border-radius: 10px;
            text-align: center;
            margin: 20px 0;
            text-decoration: line-through;
            opacity: 0.8;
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
        .cancelled-badge {
            display: inline-block;
            background: #fef2f2;
            color: #dc2626;
            padding: 8px 16px;
            border-radius: 20px;
            font-weight: 600;
            font-size: 14px;
            margin-bottom: 20px;
            border: 2px solid #fecaca;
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
        .ics-note {
            background: #fef2f2;
            border: 1px solid #fecaca;
            border-radius: 8px;
            padding: 12px 16px;
            margin: 20px 0;
            font-size: 13px;
            color: #b91c1c;
            text-align: center;
        }
        .ics-note strong {
            color: #991b1b;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="card">
            <div class="header">
                <h1>Срещата е отменена</h1>
                <p>Резервацията беше анулирана</p>
            </div>

            <div class="content">
                <p class="greeting">Здравейте,</p>

                <p class="message">
                    Срещата, организирана от <strong>{{ $organizerName }}</strong>, беше отменена.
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
                        <span class="detail-label"><span class="icon">🕐</span>Час:</span>
                        <span class="detail-value">{{ $startTime }} - {{ $endTime }}</span>
                    </div>
                    @if($duration)
                    <div class="detail-row">
                        <span class="detail-label"><span class="icon">⏱️</span>Времетраене:</span>
                        <span class="detail-value">{{ $duration }}</span>
                    </div>
                    @endif
                    <div class="detail-row">
                        <span class="detail-label"><span class="icon">❌</span>Статус:</span>
                        <span class="detail-value" style="color: #dc2626;">Отменена</span>
                    </div>
                </div>

                <div class="ics-note">
                    <strong>📅 Автоматично премахване:</strong> Към този имейл е прикачен файл <strong>cancel.ics</strong> -
                    отворете го, за да премахнете срещата автоматично от календара си.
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
