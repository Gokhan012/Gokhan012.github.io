import { createContext, useContext } from "react";

import type { MediaFile } from "../../api.ts";
import type { UploadOptions } from "../client.ts";

/** What every form needs, whatever it edits. */
export interface FormTools {
  media: readonly MediaFile[];
  /** Address of the preview: only that server hands out the files. */
  mediaBase: string;
  projects: readonly { id: string; name: string }[];
  upload: (file: File, options: UploadOptions) => Promise<{ file: MediaFile; removed: string }>;
  confirm: (label: string, run: () => void) => void;
}

export const FormContext = createContext<FormTools>({
  media: [],
  mediaBase: "",
  projects: [],
  upload: () => Promise.reject(new Error("Yükleme hazır değil.")),
  confirm: () => undefined,
});

export const useFormTools = () => useContext(FormContext);
