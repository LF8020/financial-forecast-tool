export interface Client {
    id?: number;
    name: string;
    email: string;
    phone: string;
    password: string;
    advisor?: { id: number; name: string } | null;
}

export interface Asset {
    id: number;
    name: string;
    description: string;
    worth: number;
    apr: number;
    mortgage: number;
    interest: number;
}

export interface Scenario {
    id: number;
    name: string;
    description: string;
}

export interface ScenarioRequest {
    clientId: number;
    clientPassword: string;
}

export interface Operation {
    id: number;
    assetId: number;
    type: number;
    schedule: number | null;
    worth: number;
    targetId: number | null;
    sourceId: number | null;
}