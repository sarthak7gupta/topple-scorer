import React from "react";

interface GameLayoutProps {
    children: React.ReactNode;
}

export function GameLayout({ children }: Readonly<GameLayoutProps>) {
    return (
        <div className="min-h-screen">
            <div className="container mx-auto px-3 py-4 sm:px-6">{children}</div>
        </div>
    );
}
