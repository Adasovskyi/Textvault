import { useState, DragEvent, ChangeEvent } from 'react';

export function useDropzone(onFileLoaded: (content: string, fileName: string) => void) {
    const [isDragging, setIsDragging] = useState(false);

    const readFile = (file: File) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const content = e.target?.result;
            if (typeof content === 'string') {
                onFileLoaded(content, file.name);
            }
        };
        reader.readAsText(file);
    };

    const onDragOver = (e: DragEvent<HTMLElement>) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const onDragLeave = (e: DragEvent<HTMLElement>) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const onDrop = (e: DragEvent<HTMLElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
            readFile(file);
        }
    };

    const onFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            readFile(file);
        }
    };

    return {
        isDragging,
        onDragOver,
        onDragLeave,
        onDrop,
        onFileSelect,
    };
}