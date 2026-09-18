package filebrowse

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"csgclaw/internal/apitypes"
)

func TestReadFileAcceptsTextAboveFormerPreviewLimit(t *testing.T) {
	content := strings.Repeat("preview content\n", (4*1024*1024)/16)
	root := t.TempDir()
	if err := os.WriteFile(filepath.Join(root, "large.txt"), []byte(content), 0o644); err != nil {
		t.Fatal(err)
	}
	source := fstest.MapFS{"workspace/large.txt": &fstest.MapFile{Data: []byte(content)}}
	readers := map[string]func() (apitypes.WorkspaceFile, error){
		"local": func() (apitypes.WorkspaceFile, error) { return ReadFile(root, "large.txt") },
		"embedded": func() (apitypes.WorkspaceFile, error) {
			return ReadFileFS(source, "workspace", "large.txt")
		},
	}
	for name, read := range readers {
		t.Run(name, func(t *testing.T) {
			file, err := read()
			if err != nil {
				t.Fatal(err)
			}
			if file.Truncated || file.Binary || file.Content != content {
				t.Fatalf("preview truncated=%t, binary=%t, bytes=%d, want full %d bytes", file.Truncated, file.Binary, len(file.Content), len(content))
			}
		})
	}
}

func TestListingsCarryFileModificationTime(t *testing.T) {
	root := t.TempDir()
	// A known timestamp, so the test pins that the value is the file's own
	// mtime rather than merely "some non-zero number".
	stamp := time.Date(2026, 3, 4, 5, 6, 7, 0, time.UTC)
	path := filepath.Join(root, "nested", "report.md")
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte("hello"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.Chtimes(path, stamp, stamp); err != nil {
		t.Fatal(err)
	}

	readers := map[string]func() (apitypes.WorkspaceListing, error){
		"recursive": func() (apitypes.WorkspaceListing, error) { return List(root, "") },
		"single dir": func() (apitypes.WorkspaceListing, error) {
			return ListDirectory(root, "nested")
		},
	}
	for name, read := range readers {
		t.Run(name, func(t *testing.T) {
			listing, err := read()
			if err != nil {
				t.Fatal(err)
			}
			var found bool
			for _, entry := range listing.Entries {
				if entry.Type != "file" {
					continue
				}
				found = true
				if entry.ModifiedAt != stamp.Unix() {
					t.Fatalf("%s ModifiedAt = %d, want %d", entry.Path, entry.ModifiedAt, stamp.Unix())
				}
			}
			if !found {
				t.Fatal("no file entry in listing")
			}
		})
	}
}

func TestEmbeddedListingsLeaveModificationTimeEmpty(t *testing.T) {
	// Embedded filesystems report a zero/build-time ModTime, which would read
	// as "modified in 1970" if passed through. ListFS deliberately omits it.
	source := fstest.MapFS{"workspace/skill.md": &fstest.MapFile{Data: []byte("body")}}
	listing, err := ListFS(source, "workspace", "")
	if err != nil {
		t.Fatal(err)
	}
	for _, entry := range listing.Entries {
		if entry.ModifiedAt != 0 {
			t.Fatalf("%s ModifiedAt = %d, want 0 for embedded content", entry.Path, entry.ModifiedAt)
		}
	}
}
