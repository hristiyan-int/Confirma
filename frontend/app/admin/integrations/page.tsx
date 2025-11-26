'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Plug, Webhook, MessageSquare, Workflow, Code, Copy, Check, ExternalLink, Key, Server, Plus, Trash2, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { useAdminStore } from '@/store/adminStore';
import { adminStyles, rv, gradientBg } from '@/lib/admin-styles';
import AdminHeader from '@/components/admin/AdminHeader';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminLogoutModal from '@/components/admin/AdminLogoutModal';
import AdminDeleteModal from '@/components/admin/AdminDeleteModal';
import Loading from '@/components/Loading';
import { ScreenSize, ApiKey, ApiKeyCreated } from '@/types/admin';
import { adminAPI } from '@/lib/api';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';
import { bg } from 'date-fns/locale';

export default function AdminIntegrations() {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, hasHydrated, logout, sidebarCollapsed, setSidebarCollapsed } = useAdminStore();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [screenSize, setScreenSize] = useState<ScreenSize>('lg');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // API Keys state
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [isLoadingKeys, setIsLoadingKeys] = useState(false);
  const [newApiKey, setNewApiKey] = useState<ApiKeyCreated | null>(null);
  const [showNewKeyModal, setShowNewKeyModal] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [isCreatingKey, setIsCreatingKey] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [keyToDelete, setKeyToDelete] = useState<number | null>(null);

  // Screen size detection
  useEffect(() => {
    const updateScreenSize = () => {
      const width = window.innerWidth;
      if (width < 640) setScreenSize('sm');
      else if (width < 768) setScreenSize('md');
      else if (width < 1024) setScreenSize('lg');
      else setScreenSize('xl');
    };

    updateScreenSize();
    window.addEventListener('resize', updateScreenSize);
    return () => window.removeEventListener('resize', updateScreenSize);
  }, []);

  // Auth check - wait for hydration before redirecting
  useEffect(() => {
    if (!hasHydrated) return; // Wait for hydration

    if (!isAuthenticated) {
      router.push(`/admin?redirect=${encodeURIComponent(pathname)}`);
    } else {
      setIsLoading(false);
    }
  }, [hasHydrated, isAuthenticated, router, pathname]);

  // Fetch API keys
  const fetchApiKeys = useCallback(async () => {
    setIsLoadingKeys(true);
    try {
      const response = await adminAPI.getApiKeys();
      setApiKeys(response.data.data);
    } catch (error) {
      console.error('Error fetching API keys:', error);
      toast.error('Грешка при зареждане на API ключовете');
    } finally {
      setIsLoadingKeys(false);
    }
  }, []);

  // Fetch API keys on mount
  useEffect(() => {
    if (isAuthenticated) {
      fetchApiKeys();
    }
  }, [isAuthenticated, fetchApiKeys]);

  // Create new API key
  const handleCreateApiKey = async () => {
    setIsCreatingKey(true);
    try {
      const response = await adminAPI.createApiKey(newKeyName || undefined);
      setNewApiKey(response.data.data);
      setShowNewKeyModal(true);
      setNewKeyName('');
      fetchApiKeys();
      toast.success('API ключ създаден успешно');
    } catch (error) {
      console.error('Error creating API key:', error);
      toast.error('Грешка при създаване на API ключ');
    } finally {
      setIsCreatingKey(false);
    }
  };

  // Open delete modal for API key
  const handleRevokeApiKey = (id: number) => {
    setKeyToDelete(id);
    setIsDeleteModalOpen(true);
  };

  // Confirm delete API key
  const handleDeleteConfirm = async () => {
    if (!keyToDelete) return;

    try {
      await adminAPI.revokeApiKey(keyToDelete);
      fetchApiKeys();
      toast.success('API ключ изтрит успешно');
    } catch (error) {
      console.error('Error revoking API key:', error);
      toast.error('Грешка при изтриване на API ключ');
    } finally {
      setIsDeleteModalOpen(false);
      setKeyToDelete(null);
    }
  };

  // Close new key modal
  const closeNewKeyModal = () => {
    setShowNewKeyModal(false);
    setNewApiKey(null);
    setShowToken(false);
  };

  const handleLogoutClick = () => {
    setIsLogoutModalOpen(true);
  };

  const handleLogoutConfirm = () => {
    logout();
    router.push('/admin');
  };

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(id);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // Wait for hydration before showing content
  if (!hasHydrated || !isAuthenticated) {
    return null;
  }

  if (isLoading) {
    return <Loading />;
  }

  const apiBaseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com';

  const codeExamples = {
    n8nWebhook: `// n8n Webhook Configuration за създаване на резервации
{
  "method": "POST",
  "url": "${apiBaseUrl}/api/webhooks/booking",
  "authentication": "headerAuth",
  "headerAuth": {
    "name": "X-Webhook-Token",
    "value": "your-webhook-token-from-env"
  },
  "body": {
    "user_name": "{{$json.user_name}}",
    "start_time": "{{$json.start_time}}",
    "end_time": "{{$json.end_time}}"
  }
}`,
    getAvailability: `# Проверка на свободни часове за конкретна дата
# Вариант 1: С X-Webhook-Token (от .env файла)
curl "${apiBaseUrl}/api/availability/2025-11-26" \\
  -H "X-Webhook-Token: your-webhook-token" \\
  -H "Accept: application/json"

# Вариант 2: С Bearer токен (генериран API ключ)
curl "${apiBaseUrl}/api/availability/2025-11-26" \\
  -H "Authorization: Bearer your-api-key" \\
  -H "Accept: application/json"`,

    createBooking: `# Създаване на резервация
# Вариант 1: С X-Webhook-Token
curl -X POST "${apiBaseUrl}/api/bookings" \\
  -H "X-Webhook-Token: your-webhook-token" \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json" \\
  -d '{
    "user_name": "Иван Иванов",
    "start_time": "2025-11-26 14:00:00",
    "end_time": "2025-11-26 15:30:00"
  }'

# Вариант 2: С Bearer токен (генериран API ключ)
curl -X POST "${apiBaseUrl}/api/bookings" \\
  -H "Authorization: Bearer your-api-key" \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json" \\
  -d '{
    "user_name": "Иван Иванов",
    "start_time": "2025-11-26 14:00:00",
    "end_time": "2025-11-26 15:30:00"
  }'`,

    getBooking: `# Вземане на информация за конкретна резервация
# Вариант 1: С X-Webhook-Token
curl "${apiBaseUrl}/api/bookings/123" \\
  -H "X-Webhook-Token: your-webhook-token" \\
  -H "Accept: application/json"

# Вариант 2: С Bearer токен (генериран API ключ)
curl "${apiBaseUrl}/api/bookings/123" \\
  -H "Authorization: Bearer your-api-key" \\
  -H "Accept: application/json"`,

    cancelBooking: `# Анулиране на резервация
# Вариант 1: С X-Webhook-Token
curl -X DELETE "${apiBaseUrl}/api/bookings/123" \\
  -H "X-Webhook-Token: your-webhook-token" \\
  -H "Accept: application/json"

# Вариант 2: С Bearer токен (генериран API ключ)
curl -X DELETE "${apiBaseUrl}/api/bookings/123" \\
  -H "Authorization: Bearer your-api-key" \\
  -H "Accept: application/json"`,

    webhookCreate: `# n8n Webhook Node - Създаване на резервация
# HTTP Request Method: POST
# URL: ${apiBaseUrl}/api/webhooks/booking

# Вариант 1: С X-Webhook-Token хедър
{
  "X-Webhook-Token": "your-webhook-token",
  "Content-Type": "application/json"
}

# Вариант 2: С Authorization хедър (генериран API ключ)
{
  "Authorization": "Bearer your-api-key",
  "Content-Type": "application/json"
}

# Body (JSON):
{
  "user_name": "Георги Димитров",
  "start_time": "2025-11-26 10:00:00",
  "end_time": "2025-11-26 11:30:00",
  "source": "n8n"
}`,

    n8nGetAvailability: `# n8n HTTP Request Node - Проверка на наличност
# Използвайте "Header Auth" credential или Bearer токен
{
  "method": "GET",
  "url": "${apiBaseUrl}/api/availability/2025-11-26",
  "headers": {
    "X-Webhook-Token": "your-webhook-token",
    "Accept": "application/json"
  }
}

# Алтернативно с Bearer токен:
{
  "method": "GET",
  "url": "${apiBaseUrl}/api/availability/2025-11-26",
  "headers": {
    "Authorization": "Bearer your-api-key",
    "Accept": "application/json"
  }
}`,

    n8nCreateBooking: `# n8n HTTP Request Node - Създаване на резервация
{
  "method": "POST",
  "url": "${apiBaseUrl}/api/bookings",
  "headers": {
    "X-Webhook-Token": "your-webhook-token",
    "Content-Type": "application/json",
    "Accept": "application/json"
  },
  "body": {
    "user_name": "{{$json.name}}",
    "start_time": "{{$json.date}} {{$json.start_time}}",
    "end_time": "{{$json.date}} {{$json.end_time}}"
  }
}

# Алтернативно с Bearer токен:
{
  "method": "POST",
  "url": "${apiBaseUrl}/api/bookings",
  "headers": {
    "Authorization": "Bearer your-api-key",
    "Content-Type": "application/json",
    "Accept": "application/json"
  },
  "body": {
    "user_name": "{{$json.name}}",
    "start_time": "{{$json.date}} {{$json.start_time}}",
    "end_time": "{{$json.date}} {{$json.end_time}}"
  }
}`,

    n8nCancelBooking: `# n8n HTTP Request Node - Анулиране на резервация
{
  "method": "DELETE",
  "url": "${apiBaseUrl}/api/bookings/{{$json.booking_id}}",
  "headers": {
    "X-Webhook-Token": "your-webhook-token",
    "Accept": "application/json"
  }
}

# Алтернативно с Bearer токен:
{
  "method": "DELETE",
  "url": "${apiBaseUrl}/api/bookings/{{$json.booking_id}}",
  "headers": {
    "Authorization": "Bearer your-api-key",
    "Accept": "application/json"
  }
}`,
  };

  return (
    <div
      suppressHydrationWarning
      style={{
        height: '100vh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        background: gradientBg,
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      }}
    >
      <style>{adminStyles}</style>

      <AdminHeader
        screenSize={screenSize}
        onLogoutClick={handleLogoutClick}
      />

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <AdminSidebar
          screenSize={screenSize}
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />

        <main
          style={{
            flex: 1,
            padding: rv(screenSize, '0.5rem', '0.75rem', '1rem', '1.5rem') as string,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'auto',
            boxSizing: 'border-box',
          }}
        >
          {/* Page Header */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
            marginBottom: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
          }}>
            <Plug style={{
              width: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string,
              height: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string,
              color: '#5B9FED',
            }} />
            <h1 style={{
              fontSize: rv(screenSize, '1.125rem', '1.25rem', '1.5rem', '1.75rem') as string,
              fontWeight: 700,
              color: '#2d5a87',
              margin: 0,
            }}>
              Интеграции
            </h1>
          </div>

          {/* Introduction Card */}
          <div
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.6)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
              border: '1px solid rgba(255, 255, 255, 0.4)',
              padding: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
              marginBottom: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
            }}
          >
            <p style={{
              fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
              color: '#5a7fa0',
              margin: 0,
              lineHeight: 1.6,
            }}>
              Тази страница съдържа документация за интегриране на Confirma с n8n и други платформи за автоматизация. <strong>Всички API endpoint-и изискват автентикация</strong> чрез един от следните методи: <code>X-Webhook-Token</code> хедър (от .env файла) или <code>Authorization: Bearer</code> токен (генериран API ключ от секцията по-долу). Може да създавате, проверявате и анулирате резервации програмно.
            </p>
          </div>

          {/* Integration Sections */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
          }}>

            {/* n8n Integration */}
            <IntegrationSection
              screenSize={screenSize}
              icon={Workflow}
              title="n8n Workflow Automation"
              description="Интегрирайте Confirma с n8n за автоматизиране на работни процеси. Всички endpoint-и изискват автентикация чрез X-Webhook-Token хедър или Bearer токен (генериран API ключ)."
            >
              <InfoBox screenSize={screenSize} type="warning">
                <strong>Важно за формата на датите:</strong> Системата използва формат <code>YYYY-MM-DD HH:MM:SS</code> (например: <code>2025-11-26 14:00:00</code>). Датата трябва да бъде в бъдещето и на работен ден (Пн-Пт). Часовете са между 08:30 и 18:00.
              </InfoBox>

              <h4 style={{
                fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                fontWeight: 600,
                color: '#2d5a87',
                margin: `${rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem')} 0 ${rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem')} 0`,
              }}>
                1. Проверка на свободни часове
              </h4>
              <CodeBlock
                screenSize={screenSize}
                code={codeExamples.n8nGetAvailability}
                id="n8n-get-availability"
                copiedCode={copiedCode}
                onCopy={copyToClipboard}
              />

              <h4 style={{
                fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                fontWeight: 600,
                color: '#2d5a87',
                margin: `${rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem')} 0 ${rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem')} 0`,
              }}>
                2. Създаване на резервация
              </h4>
              <CodeBlock
                screenSize={screenSize}
                code={codeExamples.n8nCreateBooking}
                id="n8n-create-booking"
                copiedCode={copiedCode}
                onCopy={copyToClipboard}
              />

              <h4 style={{
                fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                fontWeight: 600,
                color: '#2d5a87',
                margin: `${rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem')} 0 ${rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem')} 0`,
              }}>
                3. Анулиране на резервация
              </h4>
              <CodeBlock
                screenSize={screenSize}
                code={codeExamples.n8nCancelBooking}
                id="n8n-cancel-booking"
                copiedCode={copiedCode}
                onCopy={copyToClipboard}
              />

              <h4 style={{
                fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                fontWeight: 600,
                color: '#2d5a87',
                margin: `${rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem')} 0 ${rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem')} 0`,
              }}>
                4. Webhook за създаване (с токен)
              </h4>
              <CodeBlock
                screenSize={screenSize}
                code={codeExamples.webhookCreate}
                id="webhook-create"
                copiedCode={copiedCode}
                onCopy={copyToClipboard}
              />

              <InfoBox screenSize={screenSize} type="tip">
                <strong>n8n Credentials Setup:</strong> Имате два варианта:
                <ul style={{ margin: '0.5rem 0 0 1rem', paddingLeft: 0 }}>
                  <li><strong>Вариант 1:</strong> Създайте "Header Auth" credential с име <code>X-Webhook-Token</code> и стойност от вашия <code>.env</code> файл (<code>N8N_WEBHOOK_TOKEN</code>)</li>
                  <li><strong>Вариант 2:</strong> Генерирайте API ключ от секцията по-долу и използвайте "Header Auth" с <code>Authorization</code> и стойност <code>Bearer ВАШ_КЛЮЧ</code></li>
                </ul>
              </InfoBox>
            </IntegrationSection>

            {/* cURL Examples */}
            <IntegrationSection
              screenSize={screenSize}
              icon={Code}
              title="cURL Примери"
              description="Примери за използване на API endpoint-ите с cURL. Всички заявки изискват автентикация чрез X-Webhook-Token или Authorization: Bearer токен."
            >
              <h4 style={{
                fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                fontWeight: 600,
                color: '#2d5a87',
                margin: `0 0 ${rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem')} 0`,
              }}>
                Проверка на наличност
              </h4>
              <CodeBlock
                screenSize={screenSize}
                code={codeExamples.getAvailability}
                id="curl-get-availability"
                copiedCode={copiedCode}
                onCopy={copyToClipboard}
              />

              <h4 style={{
                fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                fontWeight: 600,
                color: '#2d5a87',
                margin: `${rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem')} 0 ${rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem')} 0`,
              }}>
                Създаване на резервация
              </h4>
              <CodeBlock
                screenSize={screenSize}
                code={codeExamples.createBooking}
                id="curl-create-booking"
                copiedCode={copiedCode}
                onCopy={copyToClipboard}
              />

              <h4 style={{
                fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                fontWeight: 600,
                color: '#2d5a87',
                margin: `${rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem')} 0 ${rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem')} 0`,
              }}>
                Вземане на информация за резервация
              </h4>
              <CodeBlock
                screenSize={screenSize}
                code={codeExamples.getBooking}
                id="curl-get-booking"
                copiedCode={copiedCode}
                onCopy={copyToClipboard}
              />

              <h4 style={{
                fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                fontWeight: 600,
                color: '#2d5a87',
                margin: `${rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem')} 0 ${rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem')} 0`,
              }}>
                Анулиране на резервация
              </h4>
              <CodeBlock
                screenSize={screenSize}
                code={codeExamples.cancelBooking}
                id="curl-cancel-booking"
                copiedCode={copiedCode}
                onCopy={copyToClipboard}
              />

              <InfoBox screenSize={screenSize} type="info">
                <strong>Валидационни правила:</strong>
                <ul style={{ margin: '0.5rem 0 0 1rem', paddingLeft: 0 }}>
                  <li>Датата трябва да бъде в <strong>бъдещето</strong></li>
                  <li>Само <strong>работни дни</strong> (Понеделник-Петък)</li>
                  <li>Часове между <strong>08:30 - 18:00</strong></li>
                  <li>Началният час на <strong>30-минутни интервали</strong> (08:30, 09:00, 09:30...)</li>
                  <li>Минимална продължителност: <strong>30 минути</strong></li>
                  <li>Името трябва да съдържа само <strong>букви, интервали и тирета</strong></li>
                </ul>
              </InfoBox>
            </IntegrationSection>

            {/* API Reference */}
            <IntegrationSection
              screenSize={screenSize}
              icon={Server}
              title="API Reference"
              description="Пълен списък с REST API endpoints. Всички изискват автентикация чрез X-Webhook-Token хедър или Authorization: Bearer токен."
            >
              <h4 style={{
                fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                fontWeight: 600,
                color: '#2d5a87',
                margin: `0 0 ${rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem')} 0`,
              }}>
                Налични Endpoint-и (изискват автентикация)
              </h4>
              <div style={{
                overflowX: 'auto',
              }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                }}>
                  <thead>
                    <tr style={{ backgroundColor: 'rgba(91, 159, 237, 0.1)' }}>
                      <th style={{ padding: '0.75rem', textAlign: 'left', color: '#2d5a87', fontWeight: 600, borderBottom: '2px solid rgba(91, 159, 237, 0.2)' }}>Method</th>
                      <th style={{ padding: '0.75rem', textAlign: 'left', color: '#2d5a87', fontWeight: 600, borderBottom: '2px solid rgba(91, 159, 237, 0.2)' }}>Endpoint</th>
                      <th style={{ padding: '0.75rem', textAlign: 'left', color: '#2d5a87', fontWeight: 600, borderBottom: '2px solid rgba(91, 159, 237, 0.2)' }}>Описание</th>
                      <th style={{ padding: '0.75rem', textAlign: 'left', color: '#2d5a87', fontWeight: 600, borderBottom: '2px solid rgba(91, 159, 237, 0.2)' }}>Параметри</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      {
                        method: 'GET',
                        endpoint: '/api/availability/{date}',
                        desc: 'Проверка на свободни часове за дата',
                        params: 'date: YYYY-MM-DD + Auth хедър'
                      },
                      {
                        method: 'POST',
                        endpoint: '/api/bookings',
                        desc: 'Създаване на нова резервация',
                        params: 'user_name, start_time, end_time + Auth хедър'
                      },
                      {
                        method: 'GET',
                        endpoint: '/api/bookings/{id}',
                        desc: 'Информация за конкретна резервация',
                        params: 'id: номер + Auth хедър'
                      },
                      {
                        method: 'DELETE',
                        endpoint: '/api/bookings/{id}',
                        desc: 'Анулиране на резервация',
                        params: 'id: номер + Auth хедър'
                      },
                      {
                        method: 'POST',
                        endpoint: '/api/webhooks/booking',
                        desc: 'Webhook за n8n създаване',
                        params: 'user_name, start/end_time + Auth хедър'
                      },
                    ].map((row, index) => (
                      <tr key={index} style={{ borderBottom: '1px solid rgba(91, 159, 237, 0.1)' }}>
                        <td style={{ padding: '0.75rem' }}>
                          <span style={{
                            padding: '0.25rem 0.5rem',
                            borderRadius: '0.25rem',
                            fontSize: rv(screenSize, '0.5625rem', '0.6875rem', '0.8125rem', '0.875rem') as string,
                            fontWeight: 600,
                            backgroundColor: row.method === 'GET' ? '#dbeafe' : row.method === 'POST' ? '#dcfce7' : '#fee2e2',
                            color: row.method === 'GET' ? '#1e40af' : row.method === 'POST' ? '#166534' : '#991b1b',
                          }}>
                            {row.method}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#5a7fa0', fontSize: rv(screenSize, '0.5625rem', '0.6875rem', '0.8125rem', '0.875rem') as string }}>{row.endpoint}</td>
                        <td style={{ padding: '0.75rem', color: '#5a7fa0' }}>{row.desc}</td>
                        <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#64748b', fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.8125rem') as string }}>{row.params}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <InfoBox screenSize={screenSize} type="tip">
                <strong>Формат на отговорите:</strong> Всички endpoint-и връщат JSON с полета <code>success</code>, <code>data</code> и евентуално <code>message</code>. При грешка се връща <code>errors</code> обект с детайли.
              </InfoBox>
            </IntegrationSection>

            {/* API Keys */}
            <IntegrationSection
              screenSize={screenSize}
              icon={Key}
              title="API Ключове"
              description="Генерирайте API ключове за достъп до всички endpoint-и. Използвайте ги с Authorization: Bearer хедър като алтернатива на X-Webhook-Token."
            >
              <InfoBox screenSize={screenSize} type="info">
                <strong>Как да използвате API ключовете:</strong> Добавете хедър <code>Authorization: Bearer ВАШ_API_КЛЮЧ</code> към всяка заявка. Това е алтернатива на <code>X-Webhook-Token</code> хедъра от .env файла.
              </InfoBox>
              <InfoBox screenSize={screenSize} type="warning">
                <strong>Важно:</strong> Пазете API ключовете си в тайна. Никога не ги споделяйте публично или в код repositories. Използвайте environment variables за съхранение.
              </InfoBox>

              {/* Create New API Key */}
              <div style={{
                marginTop: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
                display: 'flex',
                gap: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
                alignItems: 'flex-end',
                flexWrap: 'wrap',
              }}>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <label style={{
                    display: 'block',
                    fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                    fontWeight: 500,
                    color: '#5a7fa0',
                    marginBottom: '0.5rem',
                  }}>
                    Име на ключа (незадължително)
                  </label>
                  <input
                    type="text"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="напр. n8n-integration"
                    style={{
                      width: '100%',
                      padding: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string,
                      backgroundColor: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                      fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                      color: '#2d5a87',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
                <button
                  onClick={handleCreateApiKey}
                  disabled={isCreatingKey}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: rv(screenSize, '0.5rem 0.75rem', '0.625rem 1rem', '0.75rem 1.25rem', '0.875rem 1.5rem') as string,
                    backgroundColor: isCreatingKey ? '#94a3b8' : '#5B9FED',
                    color: 'white',
                    border: 'none',
                    borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                    fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                    fontWeight: 600,
                    cursor: isCreatingKey ? 'not-allowed' : 'pointer',
                    transition: 'background-color 200ms',
                  }}
                >
                  {isCreatingKey ? (
                    <RefreshCw style={{ width: '1rem', height: '1rem', animation: 'spin 1s linear infinite' }} />
                  ) : (
                    <Plus style={{ width: '1rem', height: '1rem' }} />
                  )}
                  Генерирай ключ
                </button>
              </div>

              {/* Existing API Keys List */}
              <div style={{
                marginTop: rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem') as string,
              }}>
                <h4 style={{
                  fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  fontWeight: 600,
                  color: '#2d5a87',
                  margin: `0 0 ${rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem')} 0`,
                }}>
                  Съществуващи ключове
                </h4>

                {isLoadingKeys ? (
                  <div style={{
                    padding: '2rem',
                    textAlign: 'center',
                    color: '#5a7fa0',
                  }}>
                    <RefreshCw style={{ width: '1.5rem', height: '1.5rem', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
                    <p style={{ marginTop: '0.5rem', fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string }}>
                      Зареждане...
                    </p>
                  </div>
                ) : apiKeys.length === 0 ? (
                  <div style={{
                    padding: rv(screenSize, '1rem', '1.25rem', '1.5rem', '2rem') as string,
                    backgroundColor: 'rgba(91, 159, 237, 0.05)',
                    borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                    border: '1px solid rgba(91, 159, 237, 0.15)',
                    textAlign: 'center',
                  }}>
                    <p style={{
                      fontSize: rv(screenSize, '0.6875rem', '0.8125rem', '0.9375rem', '1rem') as string,
                      color: '#5a7fa0',
                      margin: 0,
                    }}>
                      Няма създадени API ключове. Генерирайте първия си ключ по-горе.
                    </p>
                  </div>
                ) : (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
                  }}>
                    {apiKeys.map((key) => (
                      <div
                        key={key.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: rv(screenSize, '0.625rem', '0.75rem', '1rem', '1.25rem') as string,
                          backgroundColor: 'rgba(91, 159, 237, 0.05)',
                          borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                          border: '1px solid rgba(91, 159, 237, 0.15)',
                          flexWrap: 'wrap',
                          gap: '0.5rem',
                        }}
                      >
                        <div style={{ flex: 1, minWidth: '200px' }}>
                          <p style={{
                            fontSize: rv(screenSize, '0.6875rem', '0.8125rem', '0.9375rem', '1rem') as string,
                            fontWeight: 600,
                            color: '#2d5a87',
                            margin: 0,
                          }}>
                            {key.name}
                          </p>
                          <p style={{
                            fontSize: rv(screenSize, '0.5625rem', '0.6875rem', '0.8125rem', '0.875rem') as string,
                            color: '#5a7fa0',
                            margin: '0.25rem 0 0 0',
                          }}>
                            Създаден: {format(parseISO(key.created_at), 'dd MMM yyyy, HH:mm', { locale: bg })}
                            {key.last_used_at && (
                              <> • Последно използван: {format(parseISO(key.last_used_at), 'dd MMM yyyy, HH:mm', { locale: bg })}</>
                            )}
                          </p>
                          <code style={{
                            fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string,
                            color: '#64748b',
                            fontFamily: 'Monaco, Consolas, monospace',
                          }}>
                            {key.token_preview}
                          </code>
                        </div>
                        <button
                          onClick={() => handleRevokeApiKey(key.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.375rem',
                            padding: rv(screenSize, '0.375rem 0.625rem', '0.5rem 0.75rem', '0.625rem 1rem', '0.75rem 1.125rem') as string,
                            backgroundColor: '#fee2e2',
                            color: '#991b1b',
                            border: '1px solid #fecaca',
                            borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.5rem') as string,
                            fontSize: rv(screenSize, '0.5625rem', '0.6875rem', '0.8125rem', '0.875rem') as string,
                            fontWeight: 500,
                            cursor: 'pointer',
                            transition: 'background-color 200ms',
                          }}
                        >
                          <Trash2 style={{ width: '0.875rem', height: '0.875rem' }} />
                          Изтрий
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </IntegrationSection>

          </div>
        </main>
      </div>

      <AdminLogoutModal
        screenSize={screenSize}
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogoutConfirm}
      />

      <AdminDeleteModal
        screenSize={screenSize}
        isOpen={isDeleteModalOpen}
        count={1}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setKeyToDelete(null);
        }}
        onConfirm={handleDeleteConfirm}
        entityType="api-key"
      />

      {/* New API Key Modal */}
      {showNewKeyModal && newApiKey && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: rv(screenSize, '1rem', '1.25rem', '1.5rem', '2rem') as string,
          }}
          onClick={closeNewKeyModal}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
              padding: rv(screenSize, '1rem', '1.25rem', '1.5rem', '2rem') as string,
              maxWidth: '500px',
              width: '100%',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
            }}>
              <div style={{
                backgroundColor: '#dcfce7',
                padding: '0.625rem',
                borderRadius: '0.5rem',
              }}>
                <Check style={{ width: '1.25rem', height: '1.25rem', color: '#166534' }} />
              </div>
              <h3 style={{
                fontSize: rv(screenSize, '1rem', '1.125rem', '1.25rem', '1.375rem') as string,
                fontWeight: 600,
                color: '#2d5a87',
                margin: 0,
              }}>
                API ключ създаден
              </h3>
            </div>

            <InfoBox screenSize={screenSize} type="warning">
              <strong>Важно:</strong> Копирайте този ключ сега! Няма да можете да го видите отново след затваряне на този прозорец.
            </InfoBox>

            <div style={{ marginTop: '1rem' }}>
              <label style={{
                display: 'block',
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                fontWeight: 500,
                color: '#5a7fa0',
                marginBottom: '0.5rem',
              }}>
                Име на ключа
              </label>
              <p style={{
                fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                color: '#2d5a87',
                fontWeight: 600,
                margin: 0,
              }}>
                {newApiKey.name}
              </p>
            </div>

            <div style={{ marginTop: '1rem' }}>
              <label style={{
                display: 'block',
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                fontWeight: 500,
                color: '#5a7fa0',
                marginBottom: '0.5rem',
              }}>
                API ключ
              </label>
              <div style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}>
                <div style={{
                  flex: 1,
                  padding: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                  backgroundColor: '#f1f5f9',
                  borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                  fontFamily: 'Monaco, Consolas, monospace',
                  fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                  color: '#334155',
                  wordBreak: 'break-all',
                }}>
                  {showToken ? newApiKey.token : '•'.repeat(40)}
                </div>
                <button
                  onClick={() => setShowToken(!showToken)}
                  style={{
                    padding: '0.5rem',
                    backgroundColor: 'transparent',
                    border: '1px solid #e2e8f0',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                    color: '#5a7fa0',
                  }}
                  title={showToken ? 'Скрий' : 'Покажи'}
                >
                  {showToken ? (
                    <EyeOff style={{ width: '1rem', height: '1rem' }} />
                  ) : (
                    <Eye style={{ width: '1rem', height: '1rem' }} />
                  )}
                </button>
                <button
                  onClick={() => copyToClipboard(newApiKey.token, 'new-api-key')}
                  style={{
                    padding: '0.5rem',
                    backgroundColor: copiedCode === 'new-api-key' ? '#22c55e' : '#5B9FED',
                    border: 'none',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                    color: 'white',
                  }}
                  title="Копирай"
                >
                  {copiedCode === 'new-api-key' ? (
                    <Check style={{ width: '1rem', height: '1rem' }} />
                  ) : (
                    <Copy style={{ width: '1rem', height: '1rem' }} />
                  )}
                </button>
              </div>
            </div>

            <div style={{
              marginTop: rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem') as string,
              display: 'flex',
              justifyContent: 'flex-end',
            }}>
              <button
                onClick={closeNewKeyModal}
                style={{
                  padding: rv(screenSize, '0.5rem 1rem', '0.625rem 1.25rem', '0.75rem 1.5rem', '0.875rem 1.75rem') as string,
                  backgroundColor: '#5B9FED',
                  color: 'white',
                  border: 'none',
                  borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                  fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Затвори
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Helper Components

interface IntegrationSectionProps {
  screenSize: ScreenSize;
  icon: React.ElementType;
  title: string;
  description: string;
  children: React.ReactNode;
}

function IntegrationSection({ screenSize, icon: Icon, title, description, children }: IntegrationSectionProps) {
  return (
    <div
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.6)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
        border: '1px solid rgba(255, 255, 255, 0.4)',
        padding: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
      }}
    >
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
        marginBottom: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
      }}>
        <Icon style={{
          width: rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem') as string,
          height: rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem') as string,
          color: '#5B9FED',
        }} />
        <h3 style={{
          fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string,
          fontWeight: 600,
          color: '#2d5a87',
          margin: 0,
        }}>
          {title}
        </h3>
      </div>
      <p style={{
        fontSize: rv(screenSize, '0.6875rem', '0.8125rem', '0.9375rem', '1rem') as string,
        color: '#5a7fa0',
        margin: `0 0 ${rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem')} 0`,
        lineHeight: 1.6,
      }}>
        {description}
      </p>
      {children}
    </div>
  );
}

interface CodeBlockProps {
  screenSize: ScreenSize;
  code: string;
  id: string;
  copiedCode: string | null;
  onCopy: (text: string, id: string) => void;
}

function CodeBlock({ screenSize, code, id, copiedCode, onCopy }: CodeBlockProps) {
  const isCopied = copiedCode === id;

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => onCopy(code, id)}
        style={{
          position: 'absolute',
          top: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
          right: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
          padding: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
          backgroundColor: isCopied ? '#22c55e' : 'rgba(255, 255, 255, 0.9)',
          border: '1px solid rgba(91, 159, 237, 0.3)',
          borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.5rem') as string,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '0.25rem',
          transition: 'all 200ms',
          color: isCopied ? 'white' : '#5a7fa0',
        }}
      >
        {isCopied ? (
          <Check style={{ width: '0.875rem', height: '0.875rem' }} />
        ) : (
          <Copy style={{ width: '0.875rem', height: '0.875rem' }} />
        )}
      </button>
      <pre
        style={{
          backgroundColor: '#1e293b',
          padding: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
          borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
          overflow: 'auto',
          margin: 0,
        }}
      >
        <code style={{
          fontSize: rv(screenSize, '0.5625rem', '0.6875rem', '0.8125rem', '0.875rem') as string,
          color: '#e2e8f0',
          fontFamily: 'Monaco, Consolas, "Courier New", monospace',
          lineHeight: 1.6,
        }}>
          {code}
        </code>
      </pre>
    </div>
  );
}

interface InfoBoxProps {
  screenSize: ScreenSize;
  type: 'info' | 'warning' | 'tip';
  children: React.ReactNode;
}

function InfoBox({ screenSize, type, children }: InfoBoxProps) {
  const colors = {
    info: { bg: 'rgba(59, 130, 246, 0.1)', border: 'rgba(59, 130, 246, 0.3)', text: '#1e40af' },
    warning: { bg: 'rgba(245, 158, 11, 0.1)', border: 'rgba(245, 158, 11, 0.3)', text: '#92400e' },
    tip: { bg: 'rgba(16, 185, 129, 0.1)', border: 'rgba(16, 185, 129, 0.3)', text: '#065f46' },
  };

  const color = colors[type];

  return (
    <div
      style={{
        marginTop: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
        padding: rv(screenSize, '0.625rem', '0.75rem', '1rem', '1.25rem') as string,
        backgroundColor: color.bg,
        borderLeft: `3px solid ${color.border}`,
        borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
        fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
        color: color.text,
        lineHeight: 1.6,
      }}
    >
      {children}
    </div>
  );
}
