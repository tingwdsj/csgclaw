import {
  DefaultWorkspacePaneIds,
  WorkspacePaneTypes,
  WorkspaceTabs,
  paneFromLocation,
  pathForPane,
  workspaceHasContextSidebar,
  workspaceShowsFloatingChat,
  workspaceTabForPane,
} from "@/models/routing";

describe("task routing", () => {
  it("uses the conversation pane as the default workspace pane", () => {
    expect(paneFromLocation("/")).toEqual({ type: WorkspacePaneTypes.conversation, id: "" });
  });

  it("parses the teams route as a team pane", () => {
    expect(paneFromLocation("/teams/team-7")).toEqual({ type: WorkspacePaneTypes.team, id: "team-7" });
  });

  it("builds the teams route from a team pane", () => {
    expect(pathForPane({ type: WorkspacePaneTypes.team, id: "team-7" })).toBe("/teams/team-7");
  });

  it("parses the humans route as a human pane", () => {
    expect(paneFromLocation("/humans/u-admin")).toEqual({ type: WorkspacePaneTypes.human, id: "u-admin" });
    expect(paneFromLocation("/human/u-admin")).toEqual({ type: WorkspacePaneTypes.human, id: "u-admin" });
  });

  it("builds the humans route from a human pane", () => {
    expect(pathForPane({ type: WorkspacePaneTypes.human, id: "u-admin" })).toBe("/humans/u-admin");
  });

  it("parses model provider routes as resource-tab model panes", () => {
    expect(paneFromLocation("/models/csghub-lite")).toEqual({
      type: WorkspacePaneTypes.modelProvider,
      id: "csghub-lite",
    });
    expect(pathForPane({ type: WorkspacePaneTypes.modelProvider, id: "openai" })).toBe("/models/openai");
    expect(workspaceTabForPane({ type: WorkspacePaneTypes.modelProvider, id: "openai" })).toBe(WorkspaceTabs.hub);
  });

  it("parses the tasks route as a task pane", () => {
    expect(paneFromLocation("/tasks/task-7")).toEqual({ type: WorkspacePaneTypes.task, id: "task-7" });
  });

  it("builds the tasks route from a task pane", () => {
    expect(pathForPane({ type: WorkspacePaneTypes.task, id: "task-7" })).toBe("/tasks/task-7");
    expect(pathForPane({ type: WorkspacePaneTypes.task })).toBe("/tasks");
  });

  it("parses and builds the settings route as an independent page", () => {
    expect(paneFromLocation("/settings")).toEqual({ type: WorkspacePaneTypes.settings, id: "" });
    expect(pathForPane({ type: WorkspacePaneTypes.settings })).toBe("/settings");
  });

  it("parses hub resource routes as hub panes", () => {
    expect(paneFromLocation("/resources")).toEqual({
      type: WorkspacePaneTypes.hub,
      id: DefaultWorkspacePaneIds.hub,
    });
    expect(paneFromLocation("/hub")).toEqual({
      type: WorkspacePaneTypes.hub,
      id: DefaultWorkspacePaneIds.hub,
    });
    expect(paneFromLocation("/templates/builtin%2Fdemo")).toEqual({
      type: WorkspacePaneTypes.hub,
      id: "builtin/demo",
      resourceType: "template",
    });
    expect(paneFromLocation("/skills/demo-skill")).toEqual({
      type: WorkspacePaneTypes.hub,
      id: "demo-skill",
      resourceType: "skill",
    });
    expect(paneFromLocation("/knowledge-bases/42")).toEqual({
      type: WorkspacePaneTypes.hub,
      id: "42",
      resourceType: "knowledge",
    });
  });

  it("builds hub resource routes from hub panes", () => {
    expect(pathForPane({ type: WorkspacePaneTypes.hub, id: DefaultWorkspacePaneIds.hub })).toBe("/resources");
    expect(pathForPane({ type: WorkspacePaneTypes.hub, id: "builtin/demo", resourceType: "template" })).toBe(
      "/templates/builtin%2Fdemo",
    );
    expect(pathForPane({ type: WorkspacePaneTypes.hub, id: "demo-skill", resourceType: "skill" })).toBe(
      "/skills/demo-skill",
    );
    expect(pathForPane({ type: WorkspacePaneTypes.hub, id: "42", resourceType: "knowledge" })).toBe(
      "/knowledge-bases/42",
    );
  });

  it("maps the task pane to the tasks tab", () => {
    expect(workspaceTabForPane({ type: WorkspacePaneTypes.team, id: "team-7" })).toBe(WorkspaceTabs.agents);
    expect(workspaceTabForPane({ type: WorkspacePaneTypes.human, id: "u-admin" })).toBe(WorkspaceTabs.agents);
    expect(workspaceTabForPane({ type: WorkspacePaneTypes.task, id: "task-7" })).toBe(WorkspaceTabs.tasks);
    expect(workspaceTabForPane({ type: WorkspacePaneTypes.hub, id: DefaultWorkspacePaneIds.hub })).toBe(
      WorkspaceTabs.hub,
    );
  });

  it("keeps the list visible while a detail is open, except where tabs replaced it", () => {
    expect(workspaceHasContextSidebar({ type: WorkspacePaneTypes.conversation, id: "" })).toBe(true);
    // Opening the task board must not collapse the list it was opened from.
    // Note this is the board pane, not the tasks pane below — they differ.
    expect(workspaceHasContextSidebar({ type: WorkspacePaneTypes.taskBoard, id: "" })).toBe(true);
    // Settings has no list of its own, so it takes the full width.
    expect(workspaceHasContextSidebar({ type: WorkspacePaneTypes.settings, id: "" })).toBe(false);
    // The tasks page is the same: its column held a single row pointing back at
    // the page itself, so the board takes the width instead.
    expect(workspaceHasContextSidebar({ type: WorkspacePaneTypes.task, id: "" })).toBe(false);
    // The resources area moved its three views (templates / skills / connectors)
    // into a row of tabs, so a list column beside them only repeated the tabs.
    expect(workspaceHasContextSidebar({ type: WorkspacePaneTypes.hub, id: "hub" })).toBe(false);
  });

  it("shows floating chat only away from the conversations area", () => {
    // Open session: the pane is the conversation. No session: the pane is the
    // Manager's home, which carries its own composer and greeting. Either way
    // the launcher would duplicate what is already on screen.
    expect(workspaceShowsFloatingChat({ type: WorkspacePaneTypes.conversation, id: "room-1" })).toBe(false);
    expect(workspaceShowsFloatingChat({ type: WorkspacePaneTypes.conversation, id: "" })).toBe(false);
    expect(workspaceShowsFloatingChat({ type: WorkspacePaneTypes.agent, id: "agent-1" })).toBe(true);
    expect(workspaceShowsFloatingChat({ type: WorkspacePaneTypes.hub, id: "hub" })).toBe(true);
  });
});
