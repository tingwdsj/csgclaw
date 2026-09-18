package local

import (
	"context"
	"path/filepath"
	"testing"
)

func summariseOne(t *testing.T, root, name string) SkillSummary {
	t.Helper()
	items, err := ListSummaries(context.Background(), root)
	if err != nil {
		t.Fatalf("ListSummaries() error = %v", err)
	}
	for _, item := range items {
		if item.Name == name {
			return item
		}
	}
	t.Fatalf("ListSummaries() did not return %q, got %+v", name, items)
	return SkillSummary{}
}

func skillFiles(name string) map[string]string {
	return map[string]string{"SKILL.md": "---\nname: " + name + "\ndescription: " + name + "\n---\n"}
}

func TestInstallRecordsMarketOrigin(t *testing.T) {
	// A skill installed from the market lands in the same directory as one the
	// user made by hand. Without a recorded origin the two are indistinguishable
	// afterwards, which is how market skills came to be reported as local.
	root := t.TempDir()
	if _, err := InstallArchiveWithOptions(root, "alpha.zip", mustZip(t, skillFiles("alpha")),
		InstallArchiveOptions{Origin: SkillSourceMarket}); err != nil {
		t.Fatalf("InstallArchiveWithOptions() error = %v", err)
	}

	if got := summariseOne(t, root, "alpha").Source; got != SkillSourceMarket {
		t.Fatalf("Source = %q, want %q", got, SkillSourceMarket)
	}
}

func TestUploadWithoutOriginReportsNothing(t *testing.T) {
	// The zip-upload path is the user's own file; it must not claim an origin.
	root := t.TempDir()
	if _, err := InstallArchive(root, "alpha.zip", mustZip(t, skillFiles("alpha"))); err != nil {
		t.Fatalf("InstallArchive() error = %v", err)
	}

	if got := summariseOne(t, root, "alpha").Source; got != "" {
		t.Fatalf("Source = %q, want empty", got)
	}
}

func TestReplacingASkillRewritesItsOrigin(t *testing.T) {
	// Re-uploading over a market skill has to clear the marker, or the skill
	// keeps claiming an origin that no longer describes it.
	root := t.TempDir()
	if _, err := InstallArchiveWithOptions(root, "alpha.zip", mustZip(t, skillFiles("alpha")),
		InstallArchiveOptions{Origin: SkillSourceMarket}); err != nil {
		t.Fatalf("first install: %v", err)
	}
	if _, err := InstallArchiveWithOptions(root, "alpha.zip", mustZip(t, skillFiles("alpha")),
		InstallArchiveOptions{Replace: true}); err != nil {
		t.Fatalf("replace: %v", err)
	}

	if got := summariseOne(t, root, "alpha").Source; got != "" {
		t.Fatalf("Source after replace = %q, want empty", got)
	}
}

func TestOriginMarkerIsNotMistakenForSkillContent(t *testing.T) {
	// The marker lives inside the skill directory, so it must not show up as a
	// second skill or change how the real one reads.
	root := t.TempDir()
	if _, err := InstallArchiveWithOptions(root, "alpha.zip", mustZip(t, skillFiles("alpha")),
		InstallArchiveOptions{Origin: SkillSourceMarket}); err != nil {
		t.Fatalf("install: %v", err)
	}

	items, err := ListSummaries(context.Background(), root)
	if err != nil {
		t.Fatalf("ListSummaries() error = %v", err)
	}
	if len(items) != 1 {
		t.Fatalf("ListSummaries() returned %d items, want 1: %+v", len(items), items)
	}
	if items[0].Description != "alpha" {
		t.Fatalf("Description = %q, want %q", items[0].Description, "alpha")
	}
	if _, err := filepath.Rel(root, filepath.Join(root, "alpha", originMarkerFileName)); err != nil {
		t.Fatalf("marker path: %v", err)
	}
}
