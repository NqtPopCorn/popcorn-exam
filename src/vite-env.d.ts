/// <reference types="vite/client" />

declare module 'virtual:aptis-catalog' {
    export const TEST_CATALOG: Array<{
        id: string;
        skill: 'listening' | 'reading';
        prefix: string;
        label: string;
        testJsonPath: string;
        manifestPath?: string;
    }>;
}