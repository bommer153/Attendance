import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';

export default function ThemeToggle() {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const next = resolvedAppearance === 'dark' ? 'light' : 'dark';

    return (
        <Button
            variant="ghost"
            size="icon"
            aria-label={`Switch to ${next} mode`}
            onClick={() => updateAppearance(next)}
        >
            {next === 'light' ? <Sun /> : <Moon />}
        </Button>
    );
}
