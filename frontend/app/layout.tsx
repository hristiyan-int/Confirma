import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Confirma",
  description: "",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
        {process.env.NODE_ENV === 'development' && (
          <script
            dangerouslySetInnerHTML={{
              __html: `
                // Block Next.js HMR WebSocket connections - we use SSE instead
                (function() {
                  const OriginalWebSocket = window.WebSocket;
                  window.WebSocket = function(url, protocols) {
                    // Block HMR WebSocket connections
                    if (url.includes('/_next/webpack-hmr') || url.includes('/_next/hmr')) {
                      // Return a fake WebSocket that does nothing
                      return {
                        close: function() {},
                        send: function() {},
                        addEventListener: function() {},
                        removeEventListener: function() {},
                        CONNECTING: 0,
                        OPEN: 1,
                        CLOSING: 2,
                        CLOSED: 3,
                        readyState: 3
                      };
                    }
                    // Allow all other WebSocket connections
                    return new OriginalWebSocket(url, protocols);
                  };
                  window.WebSocket.CONNECTING = OriginalWebSocket.CONNECTING;
                  window.WebSocket.OPEN = OriginalWebSocket.OPEN;
                  window.WebSocket.CLOSING = OriginalWebSocket.CLOSING;
                  window.WebSocket.CLOSED = OriginalWebSocket.CLOSED;
                })();
              `,
            }}
          />
        )}
      </head>
      <body
        className={`${inter.variable} font-sans antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
