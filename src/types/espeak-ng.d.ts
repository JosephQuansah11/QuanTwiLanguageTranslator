declare module 'espeak-ng' {
  interface EspeakModule {
    FS: {
      readFile: (path: string) => Uint8Array;
      unlink?: (path: string) => void;
    };
  }

  export default function ESpeakNg(options?: {
    arguments?: string[];
    print?: (line: string) => void;
  }): Promise<EspeakModule>;
}
