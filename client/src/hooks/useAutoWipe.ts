import { useEffect, useState } from 'react';

export function useAutoWipe(
    isActive: boolean,
    onWipe: () => void,
    timeoutSeconds = 60
): number {
    const [secondsLeft, setSecondsLeft] = useState<number>(timeoutSeconds);

    useEffect(() => {
        if (!isActive) {
            setSecondsLeft(timeoutSeconds);
            return;
        }

        setSecondsLeft(timeoutSeconds);

        const interval = window.setInterval(() => {
            setSecondsLeft((prev) => {
                if (prev <= 1) {
                    window.clearInterval(interval);
                    onWipe();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        const handleVisibilityChange = () => {
            if (document.hidden) {
                onWipe();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [isActive, onWipe, timeoutSeconds]);

    return secondsLeft;
}