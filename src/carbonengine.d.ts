declare module '@carbonenginejs/runtime/wrap' {
  export interface TnyObject {
    dna?: string;
    GetBoundingSphere(): { centre: number[]; radius: number } | null;
  }

  export interface TnyScene {
    Fetch(options: {
      typeID?: number;
      dna?: string;
      resPath?: string;
      skinID?: number | null;
      awaitResources?: boolean;
    }): Promise<TnyObject>;
    RemoveObject(object: TnyObject): boolean;
    AddObject(object: TnyObject): boolean;
  }

  export interface TnyCamera {
    yaw?: number;
    pitch?: number;
    SetOrbit(yaw: number, pitch: number): void;
  }

  export interface TnyControls {
    /** The pointer gesture in progress ("orbit" or "pan"), or null while idle. */
    _gesture: string | null;
    Orbit(dx: number, dy: number): void;
  }

  export class Tny {
    constructor(options?: object);
    scene: TnyScene;
    camera: TnyCamera;
    controls: TnyControls;
    Initialize(options: {
      canvas: HTMLCanvasElement;
      resources?: { paths?: Record<string, string>; fetch?: typeof fetch };
      preference?: string[];
      scene?: string;
      alphaMode?: 'opaque' | 'premultiplied';
      pixelRatio?: number;
    }): Promise<Tny>;
    SetApiService(service: object | null): this;
    SetRenderHandler(handler: ((client: Tny) => void) | null): void;
    RenderScene(): void;
    Focus(object: TnyObject | null, options?: object): boolean;
  }
}
