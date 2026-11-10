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
                <h2 className="text-lg font-bold text-slate-900">Editor Avançado da Hero Page</h2>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                    A edição de banners e destaques da vitrine principal agora é feita de forma completa no novo Editor da Hero Page com suporte a banner de fundo, imagens 3D e textos.
                </p>
                <div className="pt-2">
                    <Link
                        href="/admin/hero"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/25"
                    >
                        <Sparkles className="w-4 h-4" />
                        <span>Abrir Editor da Hero Page</span>
                    </Link>
                </div>
            </div>
        </div>
    );
}
