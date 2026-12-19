'use client';

import Link from 'next/link';
import { TbArrowRight } from 'react-icons/tb';
import { useEffect, useRef, type FormEvent } from 'react';

const storageKey = 'banner-aperto-de-maos:texto';

export default function Banner({ initialText = '' }) {
  const field = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const element = field.current;
    if (!element) return;

    let text = initialText;
    try {
      text = localStorage.getItem(storageKey) ?? text;
    } catch {
      // Usa o texto inicial se o armazenamento estiver indisponível.
    }

    element.textContent = text;
  }, [initialText]);

  function saveText(event: FormEvent<HTMLHeadingElement>) {
    try {
      localStorage.setItem(storageKey, event.currentTarget.innerText);
    } catch {
      // A edição funciona mesmo sem armazenamento.
    }
  }

  return (
    <section
      className="mx-auto w-full max-w-7xl px-4 sm:px-8"
      aria-label="Parceria UGC"
    >
      <div className="flex flex-col items-start gap-6 rounded-3xl border border-indigo-100 bg-gradient-to-br from-slate-50 to-indigo-50 px-6 py-8 sm:px-10 sm:py-10 md:flex-row md:items-center md:justify-between md:gap-10 lg:px-12">
          <h2
            ref={field}
            className="min-w-0 max-w-2xl text-balance whitespace-pre-wrap break-words text-2xl font-bold leading-tight tracking-tight text-slate-900 outline-offset-4 empty:before:text-slate-400 empty:before:content-[attr(data-placeholder)] focus-visible:outline-2 focus-visible:outline-indigo-700 sm:text-3xl lg:text-4xl"
            contentEditable="plaintext-only"
            suppressContentEditableWarning
            role="textbox"
            aria-label="Texto do banner"
            aria-multiline="true"
            data-placeholder="Escreva seu texto aqui"
            onInput={saveText}
            onBlur={(event) => {
              if (!event.currentTarget.innerText.trim()) {
                event.currentTarget.textContent = '';
              }
            }}
          >
            {initialText}
          </h2>
          <Link
            href="/parcerias"
            className="inline-flex w-full shrink-0 items-center justify-center gap-2.5 rounded-xl bg-indigo-700 px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-700 sm:w-auto"
          >
            Quero ser parceiro
            <TbArrowRight aria-hidden="true" className="size-4" />
          </Link>
      </div>
    </section>
  );
}
