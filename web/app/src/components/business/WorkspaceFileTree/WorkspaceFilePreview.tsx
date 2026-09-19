import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { renderMarkdown } from "@/components/business/MessageContent/markdown";
import { Button } from "@/components/ui";
import type { WorkspaceFile } from "@/models/workspace";
import "./WorkspaceFilePreview.css";

type WorkspaceFilePreviewMode = "code" | "preview";

type WorkspaceFilePreviewProps = {
  binaryText: string;
  className?: string;
  codeText: string;
  emptyFileText: string;
  emptyHint: string;
  emptyIcon?: ReactNode;
  emptyTitle: string;
  error?: string;
  file?: WorkspaceFile | null;
  loading?: boolean;
  loadingText: string;
  previewText: string;
  truncatedText: string;
  viewToggleLabel: string;
};

export function WorkspaceFilePreview({
  binaryText,
  className = "",
  codeText,
  emptyFileText,
  emptyHint,
  emptyIcon,
  emptyTitle,
  error = "",
  file = null,
  loading = false,
  loadingText,
  previewText,
  truncatedText,
  viewToggleLabel,
}: WorkspaceFilePreviewProps) {
  const [mode, setMode] = useState<WorkspaceFilePreviewMode>("preview");
  const fileText = file && !file.binary ? file.content || emptyFileText : "";
  const lineCount = fileText ? fileText.split(/\r\n|\r|\n/).length : 0;
  const fileMeta = file?.binary ? binaryText : `${file?.size || 0} B${file?.truncated ? ` - ${truncatedText}` : ""}`;
  const markdownFile = Boolean(file && !file.binary && isMarkdownPath(file.path));
  // A file that cannot be rendered has nothing to preview, so it opens as
  // source and the switch is not offered.
  const activeMode: WorkspaceFilePreviewMode = markdownFile ? mode : "code";
  const renderedMarkdown = useMemo(() => (markdownFile ? renderMarkdown(fileText) : ""), [fileText, markdownFile]);

  useEffect(() => {
    setMode(markdownFile ? "preview" : "code");
  }, [file?.path, markdownFile]);

  return (
    <div className={`workspace-file-preview ${className}`.trim()}>
      {error ? (
        <div className="workspace-empty">{error}</div>
      ) : loading ? (
        <div className="workspace-empty">{loadingText}</div>
      ) : !file ? (
        <div className="workspace-preview-empty-state">
          {emptyIcon ? <span className="workspace-preview-empty-icon">{emptyIcon}</span> : null}
          <strong>{emptyTitle}</strong>
          <p>{emptyHint}</p>
        </div>
      ) : (
        <>
          <div className="workspace-preview-file-header">
            <strong>{file.path}</strong>
            <div className="workspace-preview-file-actions">
              <span className="workspace-preview-file-meta">{fileMeta}</span>
              {/* The switch sits in the file's own header rather than behind a
                  second window: the rendered form is what you usually want, and
                  opening a modal to see it meant the source moved out of sight
                  to show you the same file a different way. */}
              {markdownFile ? (
                <div className="workspace-preview-mode-switch" role="tablist" aria-label={viewToggleLabel}>
                  <Button
                    role="tab"
                    aria-selected={activeMode === "preview"}
                    active={activeMode === "preview"}
                    className="workspace-preview-mode-button"
                    size="sm"
                    variant="tertiaryGray"
                    onClick={() => setMode("preview")}
                  >
                    {previewText}
                  </Button>
                  <Button
                    role="tab"
                    aria-selected={activeMode === "code"}
                    active={activeMode === "code"}
                    className="workspace-preview-mode-button"
                    size="sm"
                    variant="tertiaryGray"
                    onClick={() => setMode("code")}
                  >
                    {codeText}
                  </Button>
                </div>
              ) : null}
            </div>
          </div>
          <div className="workspace-preview-body">
            {file.binary ? (
              <div className="workspace-empty">{binaryText}</div>
            ) : activeMode === "preview" ? (
              <div
                className="workspace-preview-markdown"
                dangerouslySetInnerHTML={{ __html: renderedMarkdown }}
              />
            ) : (
              <WorkspaceFileCodeView text={fileText} lineCount={lineCount} />
            )}
          </div>
        </>
      )}
    </div>
  );
}

function WorkspaceFileCodeView({
  className = "",
  lineCount,
  text,
}: {
  className?: string;
  lineCount?: number;
  text: string;
}) {
  const count = lineCount ?? (text ? text.split(/\r\n|\r|\n/).length : 0);
  return (
    <div className={`workspace-preview-code-shell ${className}`.trim()}>
      <pre className="workspace-preview-line-numbers">
        {Array.from({ length: count }, (_, index) => index + 1).join("\n")}
      </pre>
      <pre className="workspace-preview-code">{text}</pre>
    </div>
  );
}

function isMarkdownPath(path: string): boolean {
  const normalized = path.trim().toLowerCase();
  return normalized.endsWith(".md") || normalized.endsWith(".markdown");
}
