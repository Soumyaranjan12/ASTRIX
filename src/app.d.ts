type AstrixTab = { id: string; url: string; title: string; active: boolean; loading: boolean };
type AstrixBookmark = { id: string; url: string; title: string; createdAt: number; updatedAt?: number };
type AstrixHistoryEntry = { id: string; url: string; title: string; visitedAt: number };
type AstrixDownload = { id: string; filename: string; url: string; path: string; receivedBytes: number; totalBytes: number; state: "progressing" | "completed" | "interrupted" | "cancelled" | "failed"; startedAt: number };

declare global {
  interface Window {
    astrix: {
      version: () => Promise<string>;
      create: (url: string) => Promise<{ id: string; url: string; title: string }>;
      list: () => Promise<AstrixTab[]>;
      active: () => Promise<string | null>;
      activate: (id: string) => Promise<boolean>;
      reorderTabs: (sourceId: string, targetId: string) => Promise<boolean>;
      close: (id: string) => Promise<boolean>;
      navigate: (id: string, url: string) => Promise<boolean>;
      back: (id: string) => Promise<void>;
      forward: (id: string) => Promise<void>;
      reload: (id: string) => Promise<void>;
      findInPage: (id: string, text: string, forward?: boolean, findNext?: boolean) => Promise<void>;
      stopFindInPage: (id: string) => Promise<void>;
      setBounds: (bounds: { x: number; y: number; width: number; height: number }) => Promise<void>;
      bookmarks: () => Promise<AstrixBookmark[]>;
      addBookmark: (url: string, title: string) => Promise<AstrixBookmark[]>;
      removeBookmark: (id: string) => Promise<AstrixBookmark[]>;
      history: () => Promise<AstrixHistoryEntry[]>;
      clearHistory: () => Promise<AstrixHistoryEntry[]>;
      downloads: () => Promise<AstrixDownload[]>;
      openDownload: (id: string) => Promise<boolean>;
      onChanged: (callback: (tabs: AstrixTab[]) => void) => () => void;
      onDownloadsChanged: (callback: (downloads: AstrixDownload[]) => void) => () => void;
      onHistoryChanged: (callback: (history: AstrixHistoryEntry[]) => void) => () => void;
    };
  }
}
export {};
