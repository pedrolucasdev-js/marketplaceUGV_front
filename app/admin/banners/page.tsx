'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Image as ImageIcon, Sparkles } from 'lucide-react';

export default function AdminBannersPage() {
    return (
        <div className="p-6 max-w-6xl mx-auto space-y-6">
            <div className="flex items-center gap-3">
                <Link
                    href="/admin/dashboard"
                    className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                </Link>
                <div>
                    <h1 className="text-2xl font-black text-slate-900">Banners do Marketplace</h1>
                    <p className="text-xs text-slate-500">
                        Gerenciamento dos banners e campanhas de destaque da plataforma.
                    </p>
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
                    <ImageIcon className="w-8 h-8" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">Gerenciador de Banners</h2>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Os banners principais agora são exibidos diretamente no novo Hero Showcase do Marketplace.
                </p>
            </div>
        </div>
    );
}
