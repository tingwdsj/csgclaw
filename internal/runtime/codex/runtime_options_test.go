package codex

import (
	"strings"
	"testing"
)

func TestDefaultWorkspaceDirHintIsTemplatedAndShortened(t *testing.T) {
	hint := defaultWorkspaceDirHint()
	if hint == "" {
		t.Fatal("hint is empty; the field would keep saying nothing about the default")
	}
	if !strings.Contains(hint, "<agent>") {
		t.Fatalf("hint = %q, want an <agent> placeholder since the schema is per kind", hint)
	}
	if !strings.HasSuffix(hint, "/.codex/workspace") {
		t.Fatalf("hint = %q, want it to end at the workspace dir", hint)
	}
	if !strings.HasPrefix(hint, "~") && !strings.HasPrefix(hint, "/") {
		t.Fatalf("hint = %q, want an absolute or ~-shortened path", hint)
	}
	if strings.Contains(hint, "//") {
		t.Fatalf("hint = %q, want no doubled separators", hint)
	}
}

func TestWorkspaceDirDescriptionsStillLeadWithTheBaseSentence(t *testing.T) {
	// The base sentence is what the UI has always shown; the hint is appended.
	if got := workspaceDirDescriptionZh(); !strings.HasPrefix(got, "留空时使用默认 Agent 工作目录。") {
		t.Fatalf("zh description = %q", got)
	}
	if got := workspaceDirDescriptionEn(); !strings.HasPrefix(got, "Leave empty to use the default agent workspace.") {
		t.Fatalf("en description = %q", got)
	}
}
