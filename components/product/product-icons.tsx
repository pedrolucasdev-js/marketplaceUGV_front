import React from 'react';

// Ícone oficial estilizado do Robux (Hexágono inclinado com miolo)
export function RobuxIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M18.89 4.11L19.89 5.84L15.78 20.89L3.11 17.89L2.11 16.16L6.22 1.11L18.89 4.11ZM13.89 9.89L10.11 9L9.22 12.11L13 13L13.89 9.89Z"
      />
    </svg>
  );
}

// Selo de verificação azul oficial do Roblox
export function RobloxVerifiedBadge({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="#00a2ff"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
    </svg>
  );
}

// Silhueta 3D do boneco Roblox para itens sem imagem
export function RobloxAvatarPlaceholder() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center opacity-70">
      <svg
        viewBox="0 0 100 120"
        fill="#9da3a6"
        className="w-24 h-28 object-contain drop-shadow-sm"
      >
        {/* Cabeça */}
        <rect x="36" y="8" width="28" height="24" rx="4" />
        {/* Tronco */}
        <rect x="28" y="36" width="44" height="42" rx="3" />
        {/* Braço Esquerdo */}
        <rect x="10" y="36" width="14" height="40" rx="3" />
        {/* Braço Direito */}
        <rect x="76" y="36" width="14" height="40" rx="3" />
        {/* Perna Esquerda */}
        <rect x="29" y="82" width="20" height="34" rx="3" />
        {/* Perna Direita */}
        <rect x="51" y="82" width="20" height="34" rx="3" />
      </svg>
    </div>
  );
}
