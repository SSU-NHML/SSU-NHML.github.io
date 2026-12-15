{
  const preventImageAction = event => {
    if (event.target instanceof HTMLImageElement) event.preventDefault();
  };

  document.addEventListener("contextmenu", preventImageAction);
  document.addEventListener("dragstart", preventImageAction);
}
