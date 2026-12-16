// Iconbox for Figma - plugin main thread.
//
// The UI (ui.html) searches the catalog and sends plain SVG strings here;
// this side turns them into real, editable Figma nodes.

figma.showUI(__html__, { width: 400, height: 600, themeColors: true });

figma.ui.onmessage = (message) => {
  if (message.type === "insert") {
    insert(message);
  } else if (message.type === "close") {
    figma.closePlugin();
  }
};

/**
 * Drop an SVG on the current page, centred in the viewport at the requested
 * size (or its authored size when size is null).
 */
function insert({ svg, name, size }) {
  try {
    const node = figma.createNodeFromSvg(svg);
    node.name = name;
    if (size) {
      const largest = Math.max(node.width, node.height);
      if (largest > 0) node.rescale(size / largest);
    }
    figma.currentPage.appendChild(node);
    const center = figma.viewport.center;
    node.x = Math.round(center.x - node.width / 2);
    node.y = Math.round(center.y - node.height / 2);
    figma.currentPage.selection = [node];
    figma.viewport.scrollAndZoomIntoView([node]);
    figma.notify(`Inserted ${name}`, { timeout: 1500 });
  } catch (error) {
    figma.notify(`Could not insert ${name}: ${error.message}`, { error: true });
  }
}
