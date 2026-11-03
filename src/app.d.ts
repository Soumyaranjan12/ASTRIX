declare global {
  interface Window {
    astrix: {
      version: () => Promise<string>;
      create: (url: string) => Promise<{ id: string; url: string; title: string }>;
      list: () => Promise<Array<{ id: string; url: string; title: string; active: boolean; loading: boolean }>>;
      active: () => Promise<string | null>;
      activate: (id: string) => Promise<boolean>;
      close: (id: string) => Promise<boolean>;
      navigate: (id: string, url: string) => Promise<boolean>;
      back: (id: string) => Promise<void>;
      forward: (id: string) => Promise<void>;
      reload: (id: string) => Promise<void>;
      setBounds: (bounds: { x: number; y: number; width: number; height: number }) => Promise<void>;
      onChanged: (callback: (tabs: Array<{ id: string; url: string; title: string; active: boolean; loading: boolean }>) => void) => () => void;
    };
  }
}
export {};
