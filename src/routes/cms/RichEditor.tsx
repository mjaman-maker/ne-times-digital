import { useMemo, useRef, useState } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { useToast } from "@/components/ui";
import { uploadImage } from "@/lib/images";

/**
 * Quill editor. Images are compressed and uploaded to Storage, then inserted
 * by URL, so documents stay small (no base64 inside Firestore).
 */
export function RichEditor({
  value,
  onChange,
  folder,
  placeholder,
  minHeight = 500,
}: {
  value: string;
  onChange: (html: string) => void;
  folder: string;
  placeholder?: string;
  minHeight?: number;
}) {
  const quillRef = useRef<ReactQuill>(null);
  const toast = useToast();
  const [uploading, setUploading] = useState(false);

  const modules = useMemo(
    () => ({
      toolbar: {
        container: [
          [{ header: [2, 3, false] }],
          ["bold", "italic", "underline", "strike"],
          ["blockquote", { list: "ordered" }, { list: "bullet" }],
          ["link", "image", "video"],
          [{ align: [] }],
          ["clean"],
        ],
        handlers: {
          image: () => {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = "image/*";
            input.onchange = async () => {
              const file = input.files?.[0];
              const editor = quillRef.current?.getEditor();
              if (!file || !editor) return;
              setUploading(true);
              try {
                const { url } = await uploadImage(file, folder);
                const range = editor.getSelection(true);
                editor.insertEmbed(range.index, "image", url, "user");
                editor.setSelection(range.index + 1, 0);
              } catch (err) {
                toast(err instanceof Error ? err.message : "Image upload failed.", "error");
              } finally {
                setUploading(false);
              }
            };
            input.click();
          },
        },
      },
      clipboard: { matchVisual: false },
    }),
    [folder, toast],
  );

  return (
    <div className="relative rich-editor">
      {uploading && (
        <div className="absolute top-2 right-3 z-10 text-xs bg-card border border-border rounded px-2 py-1 shadow">
          Uploading image…
        </div>
      )}
      <ReactQuill
        ref={quillRef}
        theme="snow"
        value={value}
        onChange={onChange}
        modules={modules}
        placeholder={placeholder}
        style={{ ["--editor-min-height" as string]: `${minHeight}px` }}
      />
    </div>
  );
}
