"use client";

const APP_VERSION = "1.0.1";

export default function VersionFooter() {
    return (
        <footer className="fixed bottom-0 right-0 p-2 text-xs text-gray-500 dark:text-gray-400 opacity-50 hover:opacity-100 transition-opacity">
            <span>
                v{APP_VERSION} • {process.env.NODE_ENV}
            </span>
        </footer>
    );
}
