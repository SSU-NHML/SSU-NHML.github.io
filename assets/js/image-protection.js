{
  const imageAtEvent = event => {
    const path = event.composedPath();
    if (path.some(node => node instanceof HTMLImageElement)) return true;

    // Linked images can be reported as a link or picture instead of the image.
    return path.some(node => {
      if (!(node instanceof Element) || !node.matches("a, picture")) return false;

      return [...node.querySelectorAll("img")].some(image => {
        const bounds = image.getBoundingClientRect();
        return bounds.width > 0 && bounds.height > 0 &&
          event.clientX >= bounds.left && event.clientX < bounds.right &&
          event.clientY >= bounds.top && event.clientY < bounds.bottom;
      });
    });
  };

  const preventImageAction = event => {
    if (imageAtEvent(event)) event.preventDefault();
  };

  document.addEventListener("contextmenu", preventImageAction, { capture: true });
  document.addEventListener("dragstart", preventImageAction, { capture: true });
}
