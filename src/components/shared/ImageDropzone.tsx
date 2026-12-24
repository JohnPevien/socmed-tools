import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { ImagePlus, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ImageDropzoneMeta {
  width: number;
  height: number;
  name: string;
  file: File;
}

export interface ImageDropzoneProps {
  value?: string | null;
  onChange: (dataUrl: string | null, meta?: ImageDropzoneMeta) => void;
  accept?: string;
  label?: string;
  hint?: string;
  className?: string;
  compact?: boolean;
  allowVideo?: boolean;
}

interface Dimensions {
  width: number;
  height: number;
  name: string;
  source?: string;
}

function looksLikeVideoValue(value: string): boolean {
  return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(value);
}

/**
 * Drag-and-drop / click-to-browse media picker. Images are converted to
 * Data URLs and their natural dimensions are reported; with `allowVideo`
 * videos are passed through as Object URLs (valid only for the session).
 */
export function ImageDropzone({
  value,
  onChange,
  accept,
  label = "Add image",
  hint,
  className,
  compact = false,
  allowVideo = false,
}: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dimensions, setDimensions] = useState<Dimensions | null>(null);
  const [videoValue, setVideoValue] = useState<string | null>(null);
  const selectionRef = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const videoObjectUrlsRef = useRef<Set<string>>(new Set());

  const revokeAllVideoObjectUrls = () => {
    for (const url of videoObjectUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    videoObjectUrlsRef.current.clear();
  };

  const revokePreviousVideoObjectUrls = (keepUrl?: string) => {
    for (const url of [...videoObjectUrlsRef.current]) {
      if (url !== keepUrl) {
        URL.revokeObjectURL(url);
        videoObjectUrlsRef.current.delete(url);
      }
    }
  };

  // Revoke any video object URLs this component created on unmount.
  useEffect(() => {
    const urls = videoObjectUrlsRef.current;
    return () => {
      selectionRef.current += 1;
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
      urls.clear();
    };
  }, []);

  const resolvedAccept =
    accept ?? (allowVideo ? "image/*,video/*" : "image/*");
  const hasValue = Boolean(value);
  const showVideo =
    Boolean(value) && (value === videoValue || looksLikeVideoValue(value ?? ""));

  // Read natural dimensions when an image value appears from outside
  // (e.g. a saved draft, share link, or brand preset).
  useEffect(() => {
    if (!value) {
      setDimensions(null);
      return;
    }
    if (showVideo) {
      setDimensions((prev) => (prev?.source === value ? prev : null));
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) {
        setDimensions((prev) => ({
          width: img.naturalWidth,
          height: img.naturalHeight,
          name: prev?.name ?? "image",
          source: value,
        }));
      }
    };
    img.onerror = () => {
      if (!cancelled) setDimensions(null);
    };
    img.src = value;
    return () => {
      cancelled = true;
    };
    // `showVideo` is derived from `value`; re-running on value is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const openPicker = () => inputRef.current?.click();

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPicker();
    }
  };

  const handleFile = (file: File) => {
    setError(null);
    selectionRef.current += 1;
    const selection = selectionRef.current;
    const isVideo = file.type.startsWith("video/");
    if (isVideo && !allowVideo) {
      setError("Video files are not accepted here.");
      return;
    }
    if (isVideo) {
      const url = URL.createObjectURL(file);
      videoObjectUrlsRef.current.add(url);
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        if (selection !== selectionRef.current) return;
        revokePreviousVideoObjectUrls(url);
        setVideoValue(url);
        setDimensions({
          width: video.videoWidth,
          height: video.videoHeight,
          name: file.name,
          source: url,
        });
        onChange(url, {
          width: video.videoWidth,
          height: video.videoHeight,
          name: file.name,
          file,
        });
      };
      video.onerror = () => {
        if (selection !== selectionRef.current) return;
        revokePreviousVideoObjectUrls(url);
        setVideoValue(url);
        onChange(url, { width: 0, height: 0, name: file.name, file });
      };
      video.src = url;
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("That file is not an image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (selection !== selectionRef.current) return;
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) {
        setError("Could not read that file.");
        return;
      }
      const img = new Image();
      img.onload = () => {
        if (selection !== selectionRef.current) return;
        revokePreviousVideoObjectUrls();
        setDimensions({
          width: img.naturalWidth,
          height: img.naturalHeight,
          name: file.name,
          source: dataUrl,
        });
        onChange(dataUrl, {
          width: img.naturalWidth,
          height: img.naturalHeight,
          name: file.name,
          file,
        });
      };
      img.onerror = () => {
        if (selection !== selectionRef.current) return;
        setError("That file could not be read as an image.");
      };
      img.src = dataUrl;
    };
    reader.onerror = () => {
      if (selection !== selectionRef.current) return;
      setError("Could not read that file.");
    };
    reader.readAsDataURL(file);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) handleFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleClear = () => {
    selectionRef.current += 1;
    revokeAllVideoObjectUrls();
    setDimensions(null);
    setVideoValue(null);
    setError(null);
    onChange(null);
  };

  return (
    <div className={className}>
      <div
        role="button"
        tabIndex={0}
        aria-label={hasValue ? `${label} — change file` : label}
        onClick={openPicker}
        onKeyDown={handleKeyDown}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "relative flex w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-md border border-dashed border-input bg-muted/30 text-center transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isDragging && "border-primary bg-accent",
          compact ? "min-h-20 p-2" : "min-h-32 p-4",
        )}
      >
        {hasValue && value ? (
          showVideo ? (
            <video
              src={value}
              muted
              playsInline
              className={cn("w-full rounded object-contain", compact ? "max-h-24" : "max-h-40")}
            />
          ) : (
            <img
              src={value}
              alt=""
              className={cn("w-full rounded object-contain", compact ? "max-h-24" : "max-h-40")}
            />
          )
        ) : (
          <>
            <ImagePlus aria-hidden="true" className="size-6 text-muted-foreground" />
            <span className="mt-2 text-sm font-medium">{label}</span>
            <span className="mt-1 text-xs text-muted-foreground">
              {hint ?? (allowVideo ? "Drag & drop or click to browse (image or video)" : "Drag & drop or click to browse")}
            </span>
          </>
        )}
        {hasValue ? (
          <button
            type="button"
            aria-label="Remove file"
            onClick={(event) => {
              event.stopPropagation();
              handleClear();
            }}
            className="absolute right-2 top-2 inline-flex size-6 items-center justify-center rounded-full bg-background/90 text-foreground shadow hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        ) : null}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={resolvedAccept}
        className="sr-only"
        onChange={handleInputChange}
        aria-hidden="true"
        tabIndex={-1}
      />
      {dimensions ? (
        <p className="mt-1.5 text-xs text-muted-foreground">
          {dimensions.name} · {dimensions.width} × {dimensions.height}px
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
