interface BadgeProps {
  children: React.ReactNode;
  color?: string;
  variant?: 'solid' | 'outline';
}

export function Badge({ children, color = '#6b7280', variant = 'solid' }: BadgeProps) {
  if (variant === 'outline') {
    return (
      <span
        className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border animate-scale-in transition-all duration-200 hover:shadow-sm"
        style={{ color, borderColor: color }}
      >
        {children}
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium text-white animate-scale-in transition-all duration-200 hover:shadow-sm"
      style={{ backgroundColor: color }}
    >
      {children}
    </span>
  );
}
