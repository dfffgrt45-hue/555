import { useEffect, useState } from 'react';
import { BadgeCheck } from 'lucide-react';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  verified?: boolean;
  ring?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-24 h-24 text-2xl',
};

export function Avatar({ src, name, size = 'md', verified = false, ring = false, className = '' }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  const initials = (name || 'م').trim().slice(0, 1).toUpperCase();

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`${SIZE_CLASSES[size]} rounded-full overflow-hidden flex items-center justify-center font-bold bg-zinc-800 text-zinc-100 select-none ${
          ring ? 'ring-2 ring-[#ff2d55] ring-offset-2 ring-offset-zinc-950' : ''
        }`}
      >
        {src && !failed ? (
          <img
            src={src}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{initials}</span>
        )}
      </div>
      {verified && (
        <span
          className="absolute -bottom-0.5 -start-0.5 rounded-full bg-zinc-950 text-sky-400 flex items-center justify-center"
          title="حساب موثّق"
        >
          <BadgeCheck className={size === 'xl' ? 'w-6 h-6' : 'w-4 h-4'} />
        </span>
      )}
    </div>
  );
}
