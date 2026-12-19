'use client';

import React from 'react';
import Link from 'next/link';
import { TbArrowLeft, TbPhoto as ImageIcon, TbLayoutNavbar } from 'react-icons/tb';
import { AdminPage, AdminPageHeader, adminButton } from '@/components/admin/admin-page';

export default function AdminBannersPage() {
    return (
        <AdminPage>
            <AdminPageHeader
                title="Banners do marketplace"
                description="Gerenciamento dos banners e campanhas de destaque da plataforma."
                actions={
                    <Link href="/admin/dashboard" className={adminButton.secondary}>
                        <TbArrowLeft aria-hidden="true" className="size-3.5" />
                        Voltar ao painel
                    </Link>
                }
            />

            <section className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-6 py-12 text-center text-card-foreground">
                <ImageIcon aria-hidden="true" className="size-6 text-muted-foreground" />
                <h2 className="font-semibold text-foreground">Os banners agora ficam no editor do Hero</h2>
                <p className="max-w-md text-[13px] text-muted-foreground">
                    A edição de banners e destaques da vitrine principal é feita no editor do Hero, com suporte a banner de fundo, imagens 3D e textos.
                </p>
                <Link href="/admin/hero" className={`${adminButton.primary} mt-2`}>
                    <TbLayoutNavbar aria-hidden="true" className="size-3.5" />
                    Abrir editor do Hero
                </Link>
            </section>
        </AdminPage>
    );
}
