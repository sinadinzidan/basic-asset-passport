/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MOCK_MODE?: string;
  readonly VITE_DM_SPACE?: string;
  readonly VITE_DM_EXTERNAL_ID?: string;
  readonly VITE_DM_VERSION?: string;
  readonly VITE_DM_INSTANCE_SPACE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
