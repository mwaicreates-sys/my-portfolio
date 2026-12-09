(() => {
  const fontPreload = document.querySelector("link[data-site-fonts]");
  if (fontPreload) {
    const fontStylesheet = document.createElement("link");
    fontStylesheet.rel = "stylesheet";
    fontStylesheet.href = fontPreload.href;
    document.head.append(fontStylesheet);
  }

  const phraseElement = document.querySelector(".capability");
  const capabilityWindow = document.querySelector(".capability-window");
  const phrases = [
    "Digital experiences",
    "Websites",
    "Visual identities",
    "E-commerce platforms",
    "Business systems",
    "Creative experiments",
    "Interactive experiences"
  ];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const timeElements = Array.from(document.querySelectorAll(".nairobi-clock"));
  let activeIndex = 0;
  let rotationTimer;
  let swapTimer;

  if (timeElements.length) {
    const timeFormatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Nairobi",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    });
    let timeTimer;

    const updateTime = () => {
      const now = new Date();
      timeElements.forEach((timeElement) => {
        timeElement.textContent = timeFormatter.format(now) + " EAT";
        timeElement.dateTime = now.toISOString();
      });
      timeTimer = window.setTimeout(updateTime, 60_000 - (Date.now() % 60_000));
    };

    updateTime();
    document.addEventListener("visibilitychange", () => {
      window.clearTimeout(timeTimer);
      if (!document.hidden) updateTime();
    });
  }

  const heroView = document.querySelector(".hero");
  const pageViews = Array.from(document.querySelectorAll("[data-page-view]"));
  const profileDialog = document.querySelector(".profile-view");
  let profileExitTimer;
  let aboutShuffleTimer;
  let cycleAboutFonts = () => {};
  const stopAboutFontShuffle = () => {
    window.clearInterval(aboutShuffleTimer);
    aboutShuffleTimer = undefined;
  };
  const startAboutFontShuffle = () => {
    stopAboutFontShuffle();
    if (profileDialog?.open && !reducedMotion.matches) {
      aboutShuffleTimer = window.setInterval(() => cycleAboutFonts(), 3500);
    }
  };

  const activateView = (view) => {
    const activeView = ["journal", "gallery", "about"].includes(view) ? view : "work";
    document.body.dataset.activeView = activeView;
    if (heroView) heroView.hidden = activeView === "journal" || activeView === "gallery";
    pageViews.forEach((section) => {
      if (section === profileDialog) return;
      section.hidden = section.dataset.pageView !== activeView;
    });
    if (profileDialog) {
      if (activeView === "about") profileDialog.classList.remove("is-leaving");
      if (activeView === "about" && !profileDialog.open) profileDialog.showModal();
      if (activeView === "about") startAboutFontShuffle();
      if (activeView !== "about" && profileDialog.open) {
        stopAboutFontShuffle();
        profileDialog.close("route");
      }
    }
  };

  const routeFromHash = () => {
    const view = window.location.hash.slice(1);
    activateView(view);
  };

  window.addEventListener("hashchange", routeFromHash);
  routeFromHash();

  const openProfile = (event) => {
    event.preventDefault();
    if (window.location.hash !== "#about") window.location.hash = "about";
    activateView("about");
  };
  document.querySelector(".identity")?.addEventListener("click", openProfile);
  document.querySelector("[data-open-profile]")?.addEventListener("click", openProfile);

  const closeProfile = () => {
    if (window.location.hash === "#about") {
      window.history.replaceState(null, "", window.location.pathname + window.location.search + "#work");
    }
    activateView("work");
  };
  const requestProfileClose = () => {
    if (!profileDialog?.open) return;
    if (reducedMotion.matches) {
      profileDialog.close();
      return;
    }
    window.clearTimeout(profileExitTimer);
    profileDialog.classList.add("is-leaving");
    profileExitTimer = window.setTimeout(() => {
      if (profileDialog.open) profileDialog.close();
    }, 240);
  };
  profileDialog?.querySelectorAll("[data-return-to-canvas]").forEach((button) => {
    button.addEventListener("click", requestProfileClose);
  });
  profileDialog?.addEventListener("click", (event) => {
    if (event.target === profileDialog || event.target.classList?.contains("about-pasteboard")) {
      requestProfileClose();
    }
  });
  profileDialog?.addEventListener("cancel", (event) => {
    event.preventDefault();
    requestProfileClose();
  });
  profileDialog?.addEventListener("close", () => {
    window.clearTimeout(profileExitTimer);
    profileExitTimer = undefined;
    profileDialog.classList.remove("is-leaving");
    stopAboutFontShuffle();
    if (profileDialog.returnValue === "route") {
      profileDialog.returnValue = "";
      return;
    }
    closeProfile();
  });

  const journalFilters = Array.from(document.querySelectorAll("[data-journal-filter]"));
  const libraryEntries = Array.from(document.querySelectorAll("[data-library-kind]"));
  journalFilters.forEach((filter) => {
    filter.addEventListener("click", () => {
      journalFilters.forEach((item) => {
        const active = item === filter;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      libraryEntries.forEach((entry) => {
        entry.hidden = filter.dataset.journalFilter !== "all" &&
          entry.dataset.libraryKind !== filter.dataset.journalFilter;
      });
    });
  });

  const journalReader = document.querySelector(".journal-reader");
  const readerTitle = journalReader?.querySelector(".reader-title");
  const readerMeta = journalReader?.querySelector(".reader-meta");
  const readerNote = journalReader?.querySelector(".reader-note");
  const readerArt = journalReader?.querySelector(".reader-art");
  document.querySelectorAll(".library-open").forEach((button) => {
    button.addEventListener("click", () => {
      if (!journalReader || !readerTitle || !readerMeta || !readerNote || !readerArt) return;
      readerTitle.textContent = button.dataset.entryTitle || "Library note";
      readerMeta.textContent = button.dataset.entryMeta || "";
      readerNote.textContent = button.dataset.entryNote || "";
      readerArt.replaceChildren(button.querySelector(".library-art")?.cloneNode(true) || document.createTextNode(""));
      journalReader.showModal();
    });
  });
  document.querySelector(".reader-close")?.addEventListener("click", () => journalReader?.close());
  journalReader?.addEventListener("click", (event) => {
    if (event.target === journalReader) journalReader.close();
  });

  const hero = document.querySelector(".hero");
  let enforceStickerCollision;

  if (hero) {
    let activeDrag = null;
    const dragTargets = hero.querySelectorAll(".sticker, .spotify-sticker, .capability-card");
    const inspectTargets = hero.querySelectorAll(
      ".hero-title, .hero-introduction, .hero-actions, .contact-link, .work-link, .hello-link, .headline-profile-pill, .capability-window"
    );
    const inspector = document.querySelector(".inspector-panel");
    const componentTag = document.createElement("span");
    componentTag.className = "sticker-component-tag";
    componentTag.hidden = true;
    componentTag.setAttribute("aria-hidden", "true");
    hero.append(componentTag);

    const positionComponentTag = (element) => {
      if (!element.matches(".sticker")) {
        componentTag.hidden = true;
        return;
      }
      const bounds = element.getBoundingClientRect();
      const heroBounds = hero.getBoundingClientRect();
      componentTag.textContent = `❖ ${element.dataset.component || "sticker"}`;
      const left = Math.max(4, Math.min(heroBounds.width - componentTag.offsetWidth - 4, bounds.left - heroBounds.left));
      componentTag.style.left = `${left}px`;
      componentTag.style.top = `${Math.max(4, bounds.top - heroBounds.top - 21)}px`;
      componentTag.hidden = false;
    };

    const updateInspector = (element) => {
      if (!element || !inspector) return;
      positionComponentTag(element);
      const rect = element.getBoundingClientRect();
      const component = element.dataset.component || element.id || element.className || "Canvas";
      inspector.querySelector(".inspector-component").textContent = component;
      inspector.querySelector('[data-inspector="x"]').textContent = Math.round(rect.left);
      inspector.querySelector('[data-inspector="y"]').textContent = Math.round(rect.top);
      inspector.querySelector('[data-inspector="w"]').textContent = Math.round(rect.width);
      inspector.querySelector('[data-inspector="h"]').textContent = Math.round(rect.height);
      const angle = getComputedStyle(element).getPropertyValue("--sticker-angle") ||
        getComputedStyle(element).getPropertyValue("--card-angle") || "0deg";
      inspector.querySelector('[data-inspector="rotation"]').textContent = angle.trim();
    };

    inspectTargets.forEach((element) => {
      element.addEventListener("pointerenter", () => updateInspector(element));
      element.addEventListener("focus", () => updateInspector(element));
      element.addEventListener("click", () => updateInspector(element));
    });

    dragTargets.forEach((element) => {
      element.addEventListener("pointerenter", () => {
        element.classList.add("component-highlight");
        updateInspector(element);
      });
      element.addEventListener("pointerleave", () => {
        if (!element.classList.contains("is-dragging")) {
          element.classList.remove("component-highlight");
          if (element.matches(".sticker")) componentTag.hidden = true;
        }
      });
      element.addEventListener("focus", () => {
        element.classList.add("component-highlight");
        updateInspector(element);
      });
      element.addEventListener("blur", () => {
        element.classList.remove("component-highlight");
        if (element.matches(".sticker")) componentTag.hidden = true;
      });
    });

    const setPosition = (element, x, y) => {
      const bounds = element.getBoundingClientRect();
      const heroBounds = hero.getBoundingClientRect();
      const currentX = Number.parseFloat(element.style.getPropertyValue("--drag-x")) || 0;
      const currentY = Number.parseFloat(element.style.getPropertyValue("--drag-y")) || 0;
      const minX = heroBounds.left - bounds.left;
      const maxX = heroBounds.right - bounds.right;
      const minY = heroBounds.top - bounds.top;
      const maxY = heroBounds.bottom - bounds.bottom;
      const nextX = currentX + Math.min(maxX, Math.max(minX, x));
      const nextY = currentY + Math.min(maxY, Math.max(minY, y));

      element.style.setProperty("--drag-x", nextX + "px");
      element.style.setProperty("--drag-y", nextY + "px");
    };

    dragTargets.forEach((element) => {
      element.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || activeDrag) return;
        if (element.matches(".capability-card") && event.pointerType === "touch") return;
        element.classList.add("is-dragging");
        const bounds = element.getBoundingClientRect();
        element.setPointerCapture(event.pointerId);
        activeDrag = {
          element,
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          originX: event.clientX,
          originY: event.clientY,
          moved: false,
          bounds,
          originalDragX: Number.parseFloat(element.style.getPropertyValue("--drag-x")) || 0,
          originalDragY: Number.parseFloat(element.style.getPropertyValue("--drag-y")) || 0
        };
        updateInspector(element);
        if (element.matches(".sticker, .spotify-sticker")) event.preventDefault();
      });

      if (element.matches(".capability-card")) {
        element.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openWorkDetails(element);
            return;
          }
          const movement = event.shiftKey ? 32 : 12;
          const directions = {
            ArrowUp: [0, -movement],
            ArrowDown: [0, movement],
            ArrowLeft: [-movement, 0],
            ArrowRight: [movement, 0]
          };
          const direction = directions[event.key];
          if (!direction) return;
          setPosition(element, direction[0], direction[1]);
          event.preventDefault();
        });
        element.addEventListener("click", (event) => {
          if (element.dataset.suppressClick) {
            delete element.dataset.suppressClick;
            event.preventDefault();
            return;
          }
          openWorkDetails(element);
        });
      }
    });

    hero.addEventListener("pointermove", (event) => {
      if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;
      const { element, bounds, startX, startY, originX, originY } = activeDrag;
      if (Math.hypot(event.clientX - originX, event.clientY - originY) > 6) {
        activeDrag.moved = true;
      }
      const heroBounds = hero.getBoundingClientRect();
      const galleryHeading = document.querySelector(".gallery-heading");
      const safeBottom = Math.min(
        heroBounds.bottom,
        (galleryHeading?.getBoundingClientRect().top ?? heroBounds.bottom) - 24
      );
      const deltaX = Math.min(heroBounds.right - bounds.right, Math.max(heroBounds.left - bounds.left, event.clientX - startX));
      const deltaY = Math.min(safeBottom - bounds.bottom, Math.max(heroBounds.top - bounds.top, event.clientY - startY));
      const currentX = Number.parseFloat(element.style.getPropertyValue("--drag-x")) || 0;
      const currentY = Number.parseFloat(element.style.getPropertyValue("--drag-y")) || 0;
      element.style.setProperty("--drag-x", currentX + deltaX + "px");
      element.style.setProperty("--drag-y", currentY + deltaY + "px");
      updateInspector(element);
      activeDrag.startX = event.clientX;
      activeDrag.startY = event.clientY;
      activeDrag.bounds = element.getBoundingClientRect();
    });

    enforceStickerCollision = (element) => {
      const heroBounds = hero.getBoundingClientRect();
      const workHeading = document.querySelector(".gallery-heading");
      const safeBounds = {
        left: heroBounds.left + 8,
        right: heroBounds.right - 8,
        top: heroBounds.top + 8,
        bottom: Math.min(heroBounds.bottom - 8, (workHeading?.getBoundingClientRect().top ?? heroBounds.bottom) - 24)
      };
      const isVisible = (target) => {
        const style = getComputedStyle(target);
        const rect = target.getBoundingClientRect();
        return !target.hidden && style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
      };
      const stickerTargets = Array.from(hero.querySelectorAll(".sticker, .spotify-sticker")).filter((other) =>
        other !== element && isVisible(other)
      );
      const blockers = Array.from(hero.querySelectorAll(
        ".hero-title, .hero-introduction, .hero-actions, .gallery-heading, .capability-gallery, .workspace-panel, .workspace-toolbar"
      )).filter(isVisible);
      let rect = element.getBoundingClientRect();
      let dragX = Number.parseFloat(element.style.getPropertyValue("--drag-x")) || 0;
      let dragY = Number.parseFloat(element.style.getPropertyValue("--drag-y")) || 0;
      const startingDragX = dragX;
      const startingDragY = dragY;

      const expandedOverlap = (first, second, gap) =>
        first.left < second.right + gap &&
        first.right > second.left - gap &&
        first.top < second.bottom + gap &&
        first.bottom > second.top - gap;
      const blockerRects = () => blockers.flatMap((target) => {
        if (target.matches(".hero-title")) {
          return Array.from(target.querySelectorAll(".home-headline-line")).flatMap((line) => {
            const range = document.createRange();
            range.selectNodeContents(line);
            return Array.from(range.getClientRects())
              .filter((rect) => rect.width > 0 && rect.height > 0)
              .map((rect) => ({ rect, gap: 12 }));
          });
        }
        return [{ rect: target.getBoundingClientRect(), gap: 12 }];
      });
      const canPlace = (candidate) => {
        if (
          candidate.left < safeBounds.left ||
          candidate.right > safeBounds.right ||
          candidate.top < safeBounds.top ||
          candidate.bottom > safeBounds.bottom
        ) return false;
        if (stickerTargets.some((other) => expandedOverlap(candidate, other.getBoundingClientRect(), 32))) return false;
        return !blockerRects().some(({ rect: otherRect, gap }) => expandedOverlap(candidate, otherRect, gap));
      };

      for (let pass = 0; pass < 12; pass += 1) {
        const collision = [
          ...stickerTargets.map((target) => ({ rect: target.getBoundingClientRect(), gap: 32 })),
          ...blockerRects()
        ].find(({ rect: otherRect, gap }) => expandedOverlap(rect, otherRect, gap));
        if (!collision) break;
        const { rect: otherRect, gap } = collision;
        const candidates = [
          { x: otherRect.left - rect.right - gap, y: 0 },
          { x: otherRect.right - rect.left + gap, y: 0 },
          { x: 0, y: otherRect.top - rect.bottom - gap },
          { x: 0, y: otherRect.bottom - rect.top + gap }
        ].map((shift) => ({
          ...shift,
          rect: {
            left: rect.left + shift.x,
            right: rect.right + shift.x,
            top: rect.top + shift.y,
            bottom: rect.bottom + shift.y,
            width: rect.width,
            height: rect.height
          }
        })).filter(({ rect: candidate }) => canPlace(candidate));
        candidates.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
        const shift = candidates[0];
        if (!shift) break;

        dragX += shift.x;
        dragY += shift.y;
        element.style.setProperty("--drag-x", `${dragX}px`);
        element.style.setProperty("--drag-y", `${dragY}px`);
        rect = shift.rect;
      }

      if (!canPlace(rect)) {
        let nearest = null;
        const step = 16;
        for (let top = safeBounds.top; top + rect.height <= safeBounds.bottom; top += step) {
          for (let left = safeBounds.left; left + rect.width <= safeBounds.right; left += step) {
            const candidate = {
              left,
              right: left + rect.width,
              top,
              bottom: top + rect.height,
              width: rect.width,
              height: rect.height
            };
            if (!canPlace(candidate)) continue;
            const distance = Math.hypot(candidate.left - rect.left, candidate.top - rect.top);
            if (!nearest || distance < nearest.distance) nearest = { candidate, distance };
          }
        }
        if (nearest) {
          dragX += nearest.candidate.left - rect.left;
          dragY += nearest.candidate.top - rect.top;
          element.style.setProperty("--drag-x", `${dragX}px`);
          element.style.setProperty("--drag-y", `${dragY}px`);
        } else {
          element.style.setProperty("--drag-x", `${startingDragX}px`);
          element.style.setProperty("--drag-y", `${startingDragY}px`);
        }
      }
    };

    const finishDrag = (event) => {
      if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;
      const element = activeDrag.element;
      if (element.matches(".sticker, .spotify-sticker")) {
        enforceStickerCollision(element);
        componentTag.hidden = true;
      }
      if (activeDrag.moved) {
        element.dataset.suppressClick = "true";
        window.setTimeout(() => delete element.dataset.suppressClick, 350);
      }
      element.classList.remove("is-dragging");
      element.classList.remove("component-highlight");
      updateInspector(element);
      activeDrag = null;
    };

    hero.addEventListener("pointerup", finishDrag);
    hero.addEventListener("pointercancel", finishDrag);

    const stickerLayout = () => window.innerWidth <= 768 ? "mobile" : window.innerWidth < 1100 ? "tablet" : "desktop";
    let activeStickerLayout = stickerLayout();
    let activeStickerViewportWidth = window.innerWidth;
    const placeStickersSafely = () => {
      if (activeDrag) return;
      const currentLayout = stickerLayout();
      const currentWidth = window.innerWidth;
      if (currentLayout !== activeStickerLayout || (currentLayout !== "desktop" && currentWidth !== activeStickerViewportWidth)) {
        hero.querySelectorAll(".sticker, .spotify-sticker").forEach((sticker) => {
          sticker.style.removeProperty("--drag-x");
          sticker.style.removeProperty("--drag-y");
        });
        activeStickerLayout = currentLayout;
      }
      activeStickerViewportWidth = currentWidth;
      if (currentLayout !== "desktop") return;
      requestAnimationFrame(() => {
        if (activeDrag) return;
        hero.querySelectorAll(".sticker, .spotify-sticker").forEach((sticker) => {
          if (getComputedStyle(sticker).display !== "none") enforceStickerCollision(sticker);
        });
      });
    };
    window.addEventListener("load", placeStickersSafely);
    window.addEventListener("resize", placeStickersSafely, { passive: true });
    if (document.fonts?.ready) document.fonts.ready.then(placeStickersSafely);

    const topTicks = document.querySelector(".canvas-ruler-top .ruler-ticks");
    const leftTicks = document.querySelector(".canvas-ruler-left .ruler-ticks");
    const xCursor = document.querySelector(".ruler-cursor-x");
    const yCursor = document.querySelector(".ruler-cursor-y");
    const coordinates = document.querySelector(".canvas-coordinates");
    const ticks = Array.from({ length: 8 }, (_, index) => index * 200);
    if (topTicks && leftTicks) {
      topTicks.innerHTML = ticks.map((tick) => `<span>${tick}</span>`).join("");
      leftTicks.innerHTML = ticks.map((tick) => `<span>${tick}</span>`).join("");
    }

    hero.addEventListener("pointermove", (event) => {
      const bounds = hero.getBoundingClientRect();
      const x = Math.max(0, Math.round(event.clientX - bounds.left));
      const y = Math.max(0, Math.round(event.clientY - bounds.top));
      if (coordinates) coordinates.textContent = `X: ${x}, Y: ${y}`;
      if (xCursor) xCursor.style.left = `${Math.min(100, (x / bounds.width) * 100)}%`;
      if (yCursor) yCursor.style.top = `${Math.min(100, (y / bounds.height) * 100)}%`;
    });
  }

  document.querySelectorAll("[data-focus-target]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = document.getElementById(button.dataset.focusTarget) ||
        document.querySelector("." + button.dataset.focusTarget);
      if (!target) return;
      target.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "center" });
      target.classList.add("is-selected");
      updateInspectorFor(target);
    });
  });

  function updateInspectorFor(element) {
    const panel = document.querySelector(".inspector-panel");
    if (!panel) return;
    const rect = element.getBoundingClientRect();
    panel.querySelector(".inspector-component").textContent = element.dataset.component || element.id || "Canvas";
    panel.querySelector('[data-inspector="x"]').textContent = Math.round(rect.left);
    panel.querySelector('[data-inspector="y"]').textContent = Math.round(rect.top);
    panel.querySelector('[data-inspector="w"]').textContent = Math.round(rect.width);
    panel.querySelector('[data-inspector="h"]').textContent = Math.round(rect.height);
    panel.querySelector('[data-inspector="rotation"]').textContent =
      (getComputedStyle(element).getPropertyValue("--sticker-angle") ||
        getComputedStyle(element).getPropertyValue("--card-angle") || "0deg").trim();
  }

  const toolButtons = Array.from(document.querySelectorAll(".tool-button"));
  const spotifyToggle = document.querySelector(".spotify-sticker");
  const spotifyPopover = document.querySelector(".spotify-popover");
  const layersPanel = document.querySelector(".layers-panel");
  const inspectorPanel = document.querySelector(".inspector-panel");
  const desktopPanels = window.matchMedia("(min-width: 1100px)");
  const workGallery = document.querySelector(".capability-gallery");
  const workModeLabel = document.querySelector(".work-mode-label");
  const workCards = workGallery ? Array.from(workGallery.querySelectorAll(".capability-card")) : [];
  const workDetailDialog = document.querySelector(".work-detail-dialog");
  const workDetailTitle = workDetailDialog?.querySelector("#work-detail-title");
  const workDetailKicker = workDetailDialog?.querySelector(".work-detail-kicker");
  const workDetailNote = workDetailDialog?.querySelector(".work-detail-note");
  let workMode = "can";
  let workRotationTimer;

  const openWorkDetails = (card) => {
    if (!workDetailDialog || !workDetailTitle || !workDetailKicker || !workDetailNote || workDetailDialog.open) return;
    const index = card.querySelector(".card-index")?.textContent.trim() || "";
    const name = card.querySelector(".card-name")?.textContent.trim() || "Work";
    const isProjectView = workGallery?.dataset.deckView === "made";
    const projectName = card.dataset.project || name;
    workDetailTitle.textContent = isProjectView ? `${index} ${projectName}` : `${index} ${name}`;
    workDetailKicker.textContent = isProjectView
      ? `${card.dataset.projectType || "PROJECT"} / CONCEPT`
      : "CAPABILITY / CURRENT FOCUS";
    workDetailNote.textContent = isProjectView
      ? `${card.dataset.workNote || "A project concept by Gerry."} ${card.dataset.projectOutcome || ""}. Focus: ${card.dataset.projectTags || "design and interaction"}.`
      : card.dataset.workNote || "A practical area of focus in Gerry's work.";
    workDetailDialog.showModal();
  };

  const updateToolButtons = () => {
    const activeTool = document.body.dataset.canvasTool || "move";
    toolButtons.forEach((button) => {
      const tool = button.dataset.tool;
      const active = tool === "move"
        ? activeTool === "move"
        : tool === "frame"
          ? document.body.classList.contains("show-frames")
          : tool === "layers"
            ? !layersPanel?.hidden
            : tool === "inspector"
              ? !inspectorPanel?.hidden
              : tool === "audio"
                ? spotifyToggle?.getAttribute("aria-expanded") === "true"
                : false;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  };

  const selectTool = (tool) => {
    document.body.dataset.canvasTool = tool;
    if (tool === "move") document.body.classList.remove("show-frames");
    updateToolButtons();
  };

  const updatePanelState = () => {
    const anyOpen = [layersPanel, inspectorPanel].some((panel) => panel && !panel.hidden);
    document.body.classList.toggle("panels-are-hidden", !anyOpen);
    document.body.classList.toggle("panels-open", anyOpen);
    updateToolButtons();
  };

  const setPanelOpen = (panel, open) => {
    if (!panel) return;
    const shouldOpen = open && desktopPanels.matches;
    panel.hidden = !shouldOpen;
    if (shouldOpen) document.body.dataset.canvasTool = panel === layersPanel ? "layers" : "inspector";
    else if (document.body.dataset.canvasTool === (panel === layersPanel ? "layers" : "inspector")) {
      document.body.dataset.canvasTool = "move";
    }
    updatePanelState();
  };

  const animateWorkCards = () => {
    workCards.forEach((card, index) => {
      card.classList.remove("is-shuffling");
      window.setTimeout(() => card.classList.add("is-shuffling"), index * 45);
      window.setTimeout(() => card.classList.remove("is-shuffling"), 700 + index * 45);
    });
  };

  const setWorkMode = (mode) => {
    if (!workGallery || mode === workMode) return;
    workMode = mode;
    workGallery.dataset.deckView = mode;
    if (workModeLabel) {
      workModeLabel.textContent = mode === "can"
        ? "Capabilities"
        : "Concepts · tap a card to explore";
    }
    workCards.forEach((card) => {
      const index = card.querySelector(".card-index")?.textContent.trim() || "";
      const name = card.querySelector(".card-name")?.textContent.trim() || "creative work";
      card.setAttribute(
        "aria-label",
        mode === "can"
          ? `Open capability details for ${index} ${name}`
          : `View the ${card.dataset.projectType || "project"} concept ${card.dataset.project || name}`
      );
    });
    animateWorkCards();
  };

  const cycleWorkMode = () => {
    setWorkMode(workMode === "can" ? "made" : "can");
  };

  const deckIsEngaged = () =>
    Boolean(workGallery?.matches(":hover, :focus-within") || workGallery?.querySelector(".is-dragging") || workDetailDialog?.open);

  const scheduleWorkRotation = () => {
    window.clearTimeout(workRotationTimer);
    workRotationTimer = window.setTimeout(() => {
      if (document.hidden || document.body.dataset.activeView !== "work" || deckIsEngaged()) {
        scheduleWorkRotation();
        return;
      }
      cycleWorkMode();
      scheduleWorkRotation();
    }, 8000);
  };

  if (workGallery) {
    workCards.forEach((card) => {
      card.setAttribute("aria-label", `Open capability details for ${card.querySelector(".card-index")?.textContent.trim() || ""} ${card.querySelector(".card-name")?.textContent.trim() || ""}`);
    });
    workGallery.addEventListener("pointerenter", () => window.clearTimeout(workRotationTimer));
    workGallery.addEventListener("pointerleave", scheduleWorkRotation);
    workGallery.addEventListener("focusin", () => window.clearTimeout(workRotationTimer));
    workGallery.addEventListener("focusout", (event) => {
      if (!workGallery.contains(event.relatedTarget)) scheduleWorkRotation();
    });
    workGallery.addEventListener("pointerdown", () => window.clearTimeout(workRotationTimer));
    workGallery.addEventListener("pointerup", scheduleWorkRotation);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) window.clearTimeout(workRotationTimer);
      else scheduleWorkRotation();
    });
    if (!reducedMotion.matches) scheduleWorkRotation();
  }
  workDetailDialog?.querySelector(".work-detail-close")?.addEventListener("click", () => workDetailDialog.close());
  workDetailDialog?.addEventListener("click", (event) => {
    if (event.target === workDetailDialog) workDetailDialog.close();
  });
  workDetailDialog?.addEventListener("close", () => {
    if (!reducedMotion.matches) scheduleWorkRotation();
  });

  const resetStickerPositions = () => {
    const stickers = Array.from(document.querySelectorAll(".hero .sticker, .spotify-sticker"));
    stickers.forEach((sticker) => {
      sticker.style.removeProperty("--drag-x");
      sticker.style.removeProperty("--drag-y");
      sticker.classList.remove("is-selected", "component-highlight");
    });
    if (window.matchMedia("(min-width: 1100px)").matches) {
      stickers.forEach((sticker) => enforceStickerCollision?.(sticker));
    }
  };

  const openSpotify = () => {
    if (spotifyToggle) spotifyToggle.click();
  };

  const clearInspector = () => {
    if (!inspectorPanel) return;
    inspectorPanel.querySelector(".inspector-component").textContent = "Canvas";
    inspectorPanel.querySelectorAll(".inspector-fields b").forEach((field) => {
      field.textContent = field.dataset.inspector === "rotation" ? "0°" : "—";
    });
  };

  const syncPanelsToViewport = () => {
    const open = desktopPanels.matches;
    [layersPanel, inspectorPanel].forEach((panel) => {
      if (panel) panel.hidden = !open;
    });
    updatePanelState();
    panelBreakpointState = open;
  };
  let panelBreakpointState;
  const syncPanelsAfterResize = () => {
    if (panelBreakpointState !== desktopPanels.matches) syncPanelsToViewport();
  };
  syncPanelsToViewport();
  desktopPanels.addEventListener("change", syncPanelsToViewport);
  window.addEventListener("resize", syncPanelsAfterResize, { passive: true });

  selectTool("move");
  toolButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const tool = button.dataset.tool;
      if (!tool) return;
      if (tool === "move") {
        document.querySelectorAll(".is-selected").forEach((item) => item.classList.remove("is-selected"));
        clearInspector();
        selectTool("move");
      } else if (tool === "frame") {
        const showFrames = !document.body.classList.contains("show-frames");
        document.body.classList.toggle("show-frames", showFrames);
        document.body.dataset.canvasTool = showFrames ? "frame" : "move";
        updateToolButtons();
      } else if (tool === "layers") {
        setPanelOpen(layersPanel, Boolean(layersPanel?.hidden));
      } else if (tool === "inspector") {
        setPanelOpen(inspectorPanel, Boolean(inspectorPanel?.hidden));
      } else if (tool === "shuffle") {
        cycleWorkMode();
        rotatePhrase();
        scheduleWorkRotation();
      } else if (tool === "audio") {
        openSpotify();
      } else if (tool === "reset") {
        resetStickerPositions();
        const zoomOutput = document.querySelector(".zoom-value");
        if (zoomOutput) zoomOutput.textContent = "100%";
        heroView?.style.setProperty("--canvas-zoom", "1");
        selectTool("move");
      }
    });
  });

  document.querySelectorAll(".panel-close").forEach((button) => {
    button.addEventListener("click", () => {
      const panel = button.dataset.panel === "layers" ? layersPanel : inspectorPanel;
      setPanelOpen(panel, false);
    });
  });

  document.querySelectorAll(".layer-visibility").forEach((button) => {
    button.setAttribute("aria-pressed", "true");
    button.addEventListener("click", () => {
      const isVisible = button.getAttribute("aria-pressed") === "true";
      button.setAttribute("aria-pressed", String(!isVisible));
      const layerNames = {
        "hero-title": "hero",
        stickers: "stickers",
        work: "Work",
        terrain: "meadow terrain"
      };
      button.setAttribute("aria-label", `${isVisible ? "Show" : "Hide"} ${layerNames[button.dataset.layer] || "canvas"} layer`);
      button.classList.toggle("is-off", isVisible);
      const layer = button.dataset.layer;
      if (layer === "stickers") {
        document.querySelector(".sticker-field")?.classList.toggle("is-hidden", isVisible);
        document.querySelector(".mobile-sticker-zone")?.classList.toggle("is-hidden", isVisible);
        document.querySelector(".sticker-ledge")?.classList.toggle("is-hidden", isVisible);
      } else if (layer === "work") {
        document.querySelector(".gallery-heading")?.classList.toggle("is-hidden", isVisible);
        document.querySelector(".capability-gallery")?.classList.toggle("is-hidden", isVisible);
      } else if (layer === "terrain") {
        heroView?.classList.toggle("terrain-hidden", isVisible);
      } else if (layer === "hero-title") {
        ["#hero-title", ".hero-introduction", ".hero-actions"].forEach((selector) => {
          document.querySelector(selector)?.classList.toggle("is-hidden", isVisible);
        });
      }
    });
  });

  document.querySelectorAll("[data-zoom]").forEach((button) => {
    button.addEventListener("click", () => {
      const zoomOutput = document.querySelector(".zoom-value");
      const current = Number.parseInt(zoomOutput?.textContent || "100", 10);
      const next = button.dataset.zoom === "reset"
        ? 100
        : Math.max(80, Math.min(125, current + (button.dataset.zoom === "in" ? 10 : -10)));
      if (zoomOutput) zoomOutput.textContent = `${next}%`;
      heroView?.style.setProperty("--canvas-zoom", String(next / 100));
    });
  });

  const contactDialog = document.querySelector(".contact-dialog");
  document.querySelectorAll("[data-open-contact]").forEach((button) => {
    button.addEventListener("click", () => contactDialog?.showModal());
  });
  document.querySelector(".dialog-close")?.addEventListener("click", () => contactDialog?.close());
  contactDialog?.addEventListener("click", (event) => {
    if (event.target === contactDialog) contactDialog.close();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      const activeDialog = [contactDialog, journalReader, profileDialog, workDetailDialog].find((dialog) => dialog?.open);
      if (activeDialog) {
        event.preventDefault();
        if (activeDialog === profileDialog) requestProfileClose();
        else activeDialog.close();
        return;
      }
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target instanceof HTMLElement && (event.target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName))) return;
    if (profileDialog?.open) {
      const aboutShortcuts = { v: "move", f: "frame", b: "brush", t: "type", s: "shuffle", r: "reset" };
      const aboutTool = aboutShortcuts[event.key.toLowerCase()];
      if (aboutTool) {
        event.preventDefault();
        document.querySelector(`[data-about-tool="${aboutTool}"]`)?.click();
      }
      return;
    }
    const shortcuts = { v: "move", f: "frame" };
    const tool = shortcuts[event.key.toLowerCase()];
    if (!tool) return;
    toolButtons.find((button) => button.dataset.tool === tool)?.click();
  });

  if (spotifyToggle && spotifyPopover) {
    const setSpotifyOpen = (open, restoreFocus = false) => {
      const player = spotifyPopover.querySelector("iframe");
      if (open && player?.dataset.src && !player.hasAttribute("src")) {
        player.src = player.dataset.src;
        delete player.dataset.src;
      }
      spotifyToggle.setAttribute("aria-expanded", String(open));
      spotifyToggle.setAttribute("aria-label", open ? "Close Spotify player" : "Open Spotify player");
      spotifyPopover.setAttribute("aria-hidden", String(!open));
      spotifyPopover.inert = !open;
      spotifyPopover.classList.toggle("is-open", open);
      updateToolButtons();
      if (restoreFocus) spotifyToggle.focus({ preventScroll: true });
    };

    spotifyToggle.addEventListener("click", () => {
      if (spotifyToggle.dataset.suppressClick) {
        delete spotifyToggle.dataset.suppressClick;
        return;
      }
      setSpotifyOpen(spotifyToggle.getAttribute("aria-expanded") !== "true");
    });

    document.addEventListener("pointerdown", (event) => {
      if (
        spotifyPopover.classList.contains("is-open") &&
        !spotifyPopover.contains(event.target) &&
        !spotifyToggle.contains(event.target)
      ) {
        setSpotifyOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && spotifyPopover.classList.contains("is-open")) {
        setSpotifyOpen(false, true);
      }
    });
  }

  if (!phraseElement) return;

  const rotatePhrase = () => {
    if (document.body.dataset.activeView !== "work") return;
    const showNextPhrase = () => {
      activeIndex = (activeIndex + 1) % phrases.length;
      phraseElement.textContent = phrases[activeIndex];
      document.querySelector(".hero-title")?.setAttribute(
        "aria-label",
        `I turn ideas into ${phrases[activeIndex]}.`
      );
      capabilityWindow?.classList.remove("is-changing");
    };
    if (reducedMotion.matches) {
      showNextPhrase();
      return;
    }
    capabilityWindow?.classList.add("is-changing");
    window.clearTimeout(swapTimer);
    swapTimer = window.setTimeout(() => {
      showNextPhrase();
    }, 160);
  };

  capabilityWindow?.addEventListener("click", () => {
    rotatePhrase();
    if (rotationTimer) {
      window.clearInterval(rotationTimer);
      rotationTimer = window.setInterval(rotatePhrase, 3000);
    }
  });

  const startRotation = () => {
    if (rotationTimer || reducedMotion.matches) return;
    rotationTimer = window.setInterval(rotatePhrase, 3000);
  };

  const stopRotation = () => {
    window.clearInterval(rotationTimer);
    window.clearTimeout(swapTimer);
    rotationTimer = undefined;
    swapTimer = undefined;
    capabilityWindow?.classList.remove("is-changing");
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopRotation();
      stopAboutFontShuffle();
    } else {
      startRotation();
      startAboutFontShuffle();
    }
  });

  startRotation();

  const aboutArtboard = profileDialog?.querySelector(".about-artboard");
  if (profileDialog && aboutArtboard) {
    const aboutHighlights = Array.from(profileDialog.querySelectorAll("[data-font-target]"));
    const aboutFontOptions = [
      { name: "Instrument Serif", family: "'Instrument Serif', serif", style: "normal", weight: "400" },
      { name: "Instrument Serif Italic", family: "'Instrument Serif', serif", style: "italic", weight: "400" },
      { name: "Plus Jakarta Sans", family: "'Plus Jakarta Sans', sans-serif", style: "normal", weight: "500" },
      { name: "JetBrains Mono", family: "'JetBrains Mono', monospace", style: "normal", weight: "400" },
      { name: "Playfair Display Italic", family: "'Playfair Display', serif", style: "italic", weight: "400" }
    ];
    const brushPalette = [
      { name: "Terracotta", wash: "rgba(232, 138, 86, .38)", ink: "#E88A56" },
      { name: "Cobalt", wash: "rgba(96, 152, 235, .32)", ink: "#6098EB" },
      { name: "Sage", wash: "rgba(116, 184, 128, .38)", ink: "#74B880" },
      { name: "Ochre", wash: "rgba(211, 174, 84, .38)", ink: "#D3AE54" }
    ];
    const defaultAboutCopy = Object.fromEntries(
      Array.from(profileDialog.querySelectorAll("[data-editable-text]")).map((element) => [
        element.dataset.editableText,
        element.textContent
      ])
    );
    const aboutFontIndices = new Map(aboutHighlights.map((element) => [element, 0]));
    const aboutTools = Array.from(profileDialog.querySelectorAll(".about-tool"));
    const aboutCapabilities = Array.from(profileDialog.querySelectorAll("[data-about-capability]"));
    const capabilityFilters = Array.from(profileDialog.querySelectorAll("[data-capability-filter]"));
    const capabilityCanvas = profileDialog.querySelector(".about-node-canvas");
    const capabilityWires = profileDialog.querySelector(".about-prototype-noodles");
    const aboutSummary = profileDialog.querySelector(".about-capability-summary");
    const drawLayer = profileDialog.querySelector(".about-draw-layer");
    const drawGroup = profileDialog.querySelector("[data-about-strokes]");
    const brushSwatch = profileDialog.querySelector("[data-cycle-brush]");
    const aboutCursors = Array.from(profileDialog.querySelectorAll(".about-cursor"));
    const aboutStickers = Array.from(profileDialog.querySelectorAll("[data-about-sticker]"));
    const prototypePanels = Array.from(profileDialog.querySelectorAll("[data-prototype-panel]"));
    const prototypeStage = profileDialog.querySelector("#prototype-stage");
    const prototypeName = profileDialog.querySelector("#prototype-current-name");
    const prototypeIndex = profileDialog.querySelector("#prototype-current-index");
    const prototypePlayButton = profileDialog.querySelector("[data-prototype-play]");
    const prototypeReplayButton = profileDialog.querySelector("[data-prototype-replay]");
    let prototypeInterval = null;
    const stopPrototypePlayback = () => {
      window.clearInterval(prototypeInterval);
      prototypeInterval = null;
      if (prototypePlayButton) {
        prototypePlayButton.setAttribute("aria-pressed", "false");
        prototypePlayButton.textContent = "▶ Auto-play";
      }
      prototypeStage?.classList.remove("is-playing");
    };
    function drawCapabilityWires() {
      if (!capabilityCanvas || !capabilityWires) return;
      const canvasRect = capabilityCanvas.getBoundingClientRect();
      if (!canvasRect.width || !canvasRect.height) return;
      const visibleCards = aboutCapabilities.filter((card) => !card.hidden).map((card) => {
        const rect = card.getBoundingClientRect();
        return { card, rect, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2 };
      });
      capabilityWires.setAttribute("viewBox", `0 0 ${canvasRect.width} ${canvasRect.height}`);
      capabilityWires.replaceChildren();

      const rows = [];
      visibleCards.sort((a, b) => a.cy - b.cy).forEach((entry) => {
        let row = rows.find((candidate) => Math.abs(candidate.cy - entry.cy) < 24);
        if (!row) { row = { cy: entry.cy, cards: [] }; rows.push(row); }
        row.cards.push(entry);
        row.cy = row.cards.reduce((sum, item) => sum + item.cy, 0) / row.cards.length;
      });
      const readingOrder = rows.flatMap((row, index) => {
        row.cards.sort((a, b) => a.cx - b.cx);
        return index % 2 ? row.cards.reverse() : row.cards;
      });
      const toPoint = (x, y) => `${(x - canvasRect.left).toFixed(1)} ${(y - canvasRect.top).toFixed(1)}`;

      for (let index = 0; index < readingOrder.length - 1; index += 1) {
        const from = readingOrder[index];
        const to = readingOrder[index + 1];
        const rowJump = Math.abs(to.cy - from.cy) > 24;
        let x1, y1, x2, y2, d;
        if (rowJump) {
          const down = to.cy > from.cy;
          x1 = from.cx; y1 = down ? from.rect.bottom : from.rect.top;
          x2 = to.cx; y2 = down ? to.rect.top : to.rect.bottom;
          const bend = Math.max(16, Math.abs(y2 - y1) * .42);
          d = `M ${toPoint(x1, y1)} C ${toPoint(x1, y1 + (down ? bend : -bend))}, ${toPoint(x2, y2 - (down ? bend : -bend))}, ${toPoint(x2, y2)}`;
        } else {
          const forward = to.cx >= from.cx;
          x1 = forward ? from.rect.right : from.rect.left; y1 = from.cy;
          x2 = forward ? to.rect.left : to.rect.right; y2 = to.cy;
          const bend = (x2 - x1) * .46;
          d = `M ${toPoint(x1, y1)} C ${toPoint(x1 + bend, y1 - 14)}, ${toPoint(x2 - bend, y2 - 14)}, ${toPoint(x2, y2)}`;
        }
        const wire = document.createElementNS(svgNamespace, "path");
        wire.setAttribute("d", d);
        wire.setAttribute("class", `prototype-wire${from.card.classList.contains("is-active") || to.card.classList.contains("is-active") ? " is-current" : ""}`);
        capabilityWires.append(wire);
        [[x1, y1], [x2, y2]].forEach(([x, y]) => {
          const node = document.createElementNS(svgNamespace, "circle");
          node.setAttribute("cx", String(x - canvasRect.left));
          node.setAttribute("cy", String(y - canvasRect.top));
          node.setAttribute("r", "4.5");
          node.setAttribute("class", "prototype-node");
          capabilityWires.append(node);
        });
      }
    }
    const setCapabilityFilter = (filter) => {
      capabilityFilters.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.capabilityFilter === filter)));
      let visibleCount = 0;
      let hiddenSelection = false;
      aboutCapabilities.forEach((card) => {
        const visible = filter === "all" || card.dataset.capabilityCategory === filter;
        card.hidden = !visible;
        if (visible) visibleCount += 1;
        if (!visible && card.classList.contains("is-active")) {
          hiddenSelection = true;
          card.classList.remove("is-active");
          card.removeAttribute("aria-current");
        }
      });
      const frame = profileDialog.querySelector(".capability-frame");
      if (hiddenSelection) frame?.classList.remove("has-selection");
      frame?.classList.toggle("has-filter", filter !== "all");
      if (aboutSummary && !frame?.classList.contains("has-selection")) {
        aboutSummary.textContent = filter === "all"
          ? "Select a flow to see how I work and a practical example."
          : `${visibleCount} ${filter} ${visibleCount === 1 ? "frame" : "frames"} · Select one to explore the details.`;
      }
      window.requestAnimationFrame(() => window.requestAnimationFrame(drawCapabilityWires));
    };
    capabilityFilters.forEach((button) => button.addEventListener("click", () => setCapabilityFilter(button.dataset.capabilityFilter || "all")));
    window.addEventListener("resize", drawCapabilityWires, { passive: true });
    if (window.ResizeObserver && capabilityCanvas) new ResizeObserver(drawCapabilityWires).observe(capabilityCanvas);
    if (window.MutationObserver) {
      const capabilityDialogObserver = new MutationObserver(() => window.requestAnimationFrame(drawCapabilityWires));
      capabilityDialogObserver.observe(profileDialog, { attributes: true, attributeFilter: ["open"] });
    }
    const svgNamespace = "http://www.w3.org/2000/svg";
    let activeAboutMode = "move";
    let brushIndex = 0;
    let activeDrawing = null;
    let activeStickerDrag = null;

    const applyAboutFont = (element, index, animate = true) => {
      const fontIndex = (index + aboutFontOptions.length) % aboutFontOptions.length;
      const font = aboutFontOptions[fontIndex];
      if (animate) element.classList.add("is-font-shuffling");
      aboutFontIndices.set(element, fontIndex);
      element.style.fontFamily = font.family;
      element.style.fontStyle = font.style;
      element.style.fontWeight = font.weight;
      element.dataset.fontIndex = String(fontIndex);
      if (animate) window.requestAnimationFrame(() => element.classList.remove("is-font-shuffling"));
    };

    const measureHighlight = (element) => {
      const bounds = element.getBoundingClientRect();
      const dimension = element.querySelector(".about-dimension");
      if (dimension) dimension.textContent = `${Math.round(bounds.width)} × ${Math.round(bounds.height)}`;
    };

    aboutHighlights.forEach((element) => {
      applyAboutFont(element, 0, false);
      measureHighlight(element);
      element.addEventListener("click", (event) => {
        if (event.detail > 1 || event.target.closest("[contenteditable='true']")) return;
        const index = aboutFontIndices.get(element) || 0;
        applyAboutFont(element, index + 1);
      });
    });

    cycleAboutFonts = () => {
      aboutHighlights.forEach((element) => {
        const index = aboutFontIndices.get(element) || 0;
        applyAboutFont(element, index + 1);
      });
    };

    const applyBrushPalette = () => {
      aboutHighlights.forEach((element, index) => {
        const color = brushPalette[(brushIndex + index) % brushPalette.length];
        element.style.setProperty("--brush-color", color.wash);
      });
      if (brushSwatch) {
        brushSwatch.style.backgroundColor = brushPalette[brushIndex].ink;
        brushSwatch.setAttribute("aria-label", `Cycle brush color; current color ${brushPalette[brushIndex].name}`);
      }
    };

    const cycleBrushPalette = () => {
      brushIndex = (brushIndex + 1) % brushPalette.length;
      applyBrushPalette();
    };
    applyBrushPalette();

    const setEditable = (element, editing) => {
      element.contentEditable = String(editing);
      element.classList.toggle("is-editing", editing);
      if (editing) element.focus({ preventScroll: true });
    };

    const editableElements = Array.from(profileDialog.querySelectorAll("[data-editable-text]"));
    editableElements.forEach((element) => {
      element.addEventListener("dblclick", (event) => {
        event.preventDefault();
        event.stopPropagation();
        setEditable(element, true);
      });
      element.addEventListener("blur", () => {
        element.classList.remove("is-editing");
        if (activeAboutMode !== "type") element.contentEditable = "false";
      });
    });

    const updateAboutTools = () => {
      aboutTools.forEach((button) => {
        const tool = button.dataset.aboutTool;
        const active = tool === "move"
          ? activeAboutMode === "move"
          : tool === "frame"
            ? profileDialog.classList.contains("show-guides")
            : tool === "brush"
              ? activeAboutMode === "brush"
              : tool === "type"
                ? activeAboutMode === "type"
                : false;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      profileDialog.dataset.aboutTool = activeAboutMode;
      profileDialog.classList.toggle("brush-active", activeAboutMode === "brush");
      profileDialog.classList.toggle("type-active", activeAboutMode === "type");
    };

    const setAboutMode = (mode) => {
      if (activeAboutMode === "type" && mode !== "type") {
        editableElements.forEach((element) => setEditable(element, false));
      }
      activeAboutMode = mode;
      if (mode === "type") {
        editableElements.forEach((element) => {
          element.contentEditable = "true";
        });
        editableElements[0]?.focus({ preventScroll: true });
      }
      updateAboutTools();
    };

    const resetAboutCanvas = () => {
      stopPrototypePlayback();
      editableElements.forEach((element) => {
        element.textContent = defaultAboutCopy[element.dataset.editableText] || "";
        element.contentEditable = "false";
        element.classList.remove("is-editing");
      });
      aboutHighlights.forEach((element) => applyAboutFont(element, 0, false));
      brushIndex = 0;
      applyBrushPalette();
      drawGroup?.replaceChildren();
      profileDialog.classList.remove("has-drawings", "show-guides");
      if (aboutSummary) aboutSummary.textContent = "Select a flow to see how I work and a practical example.";
      profileDialog.querySelector(".capability-frame")?.classList.remove("has-selection");
      setCapabilityFilter("all");
      aboutCapabilities.forEach((button) => {
        button.classList.remove("is-active");
        button.removeAttribute("aria-current");
        button.setAttribute("aria-selected", "false");
        button.tabIndex = -1;
      });
      aboutCapabilities.forEach((card) => {
        card.classList.remove("is-mobile-preview");
        const preview = card.querySelector(".node-preview-toggle");
        preview?.setAttribute("aria-pressed", "false");
        const caption = preview?.querySelector("small");
        if (caption) caption.textContent = "Desktop · tap for mobile";
        const cart = card.querySelector(".cart-toggle");
        if (cart) {
          cart.setAttribute("aria-pressed", "false");
          cart.textContent = "+ Add";
        }
        const gesture = card.querySelector(".gesture-toggle");
        gesture?.setAttribute("aria-pressed", "false");
        card.querySelector(".gesture-preview")?.classList.remove("is-active");
        const route = card.querySelector(".routing-preview");
        if (route) {
          clearInterval(route.routeTimer);
          route.classList.remove("is-running");
          route.querySelectorAll("[data-route-step]").forEach((step) => step.classList.remove("is-route-active", "is-route-done"));
          const replay = route.querySelector(".route-replay");
          if (replay) { replay.disabled = false; replay.setAttribute("aria-label", "Run order automation"); }
        }
        const specimen = card.querySelector(".identity-preview");
        specimen?.style.removeProperty("--brand-mark-color");
        specimen?.style.removeProperty("--brand-type-color");
        specimen?.querySelectorAll("[data-brand-color]").forEach((swatch) => swatch.removeAttribute("aria-pressed"));
      });
      const metric = profileDialog.querySelector("[data-campaign-metric]");
      if (metric) {
        metric.dataset.metric = "3.8× ROAS";
        metric.textContent = "3.8× ROAS";
      }
      const store = profileDialog.querySelector(".store-concept");
      const addButton = store?.querySelector(".cart-toggle");
      if (addButton) {
        addButton.setAttribute("aria-pressed", "false");
        addButton.innerHTML = "Add to bag <span>↗</span>";
        addButton.disabled = false;
      }
      const bagCount = store?.querySelector("[data-bag-count]");
      if (bagCount) bagCount.textContent = "0";
      store?.querySelector("[data-shop-bag]")?.setAttribute("aria-expanded", "false");
      store?.classList.remove("is-bag-open");
      store?.querySelectorAll("[data-inventory-item]").forEach((item) => {
        const defaults = { runner: "12", tote: "8", jacket: "7" };
        const stock = defaults[item.dataset.inventoryItem] || "0";
        item.querySelector("[data-stock-value]").textContent = stock;
      });
      if (store?.querySelector("[data-stock-total]")) store.querySelector("[data-stock-total]").textContent = "27";
      if (store?.querySelector("[data-runner-stock-inline]")) store.querySelector("[data-runner-stock-inline]").textContent = "12";
      store?.querySelector(".shop-featured")?.classList.remove("is-added");
      const cartFeedback = store?.querySelector("[data-cart-feedback]");
      if (cartFeedback) { cartFeedback.textContent = "Fast dispatch · Easy returns"; cartFeedback.classList.remove("is-success"); }
      store?.querySelectorAll(".shop-sizes button").forEach((size, index) => size.classList.toggle("is-size-active", index === 1));
      const payment = profileDialog.querySelector(".payment-concept");
      payment?.classList.remove("is-paid");
      if (payment) {
        payment.classList.remove("is-week-view");
        payment.querySelector("[data-saas-status]").textContent = "Due today";
        payment.querySelector("[data-saas-feedback]").textContent = "Confirm the incoming payment to update the books.";
        payment.querySelector("[data-saas-paid]").innerHTML = "Confirm payment <span>↗</span>";
        payment.querySelector("[data-saas-paid]").disabled = false;
        payment.querySelector(".saas-invoice-card")?.classList.remove("is-paid");
        const recentStatus = payment.querySelector(".saas-recent .is-processing, .saas-recent .is-paid");
        if (recentStatus) { recentStatus.className = "is-processing"; recentStatus.textContent = "Processing"; }
        const revenue = payment.querySelector(".saas-stats article b");
        if (revenue) revenue.textContent = "$48,290";
        payment.querySelector("[data-saas-revenue-caption]").textContent = "compared to last month";
        payment.querySelector("[data-saas-target]").textContent = "Target $45k";
        payment.querySelector("[data-saas-range-caption]").textContent = "Steady growth across the month";
        const rangeButton = payment.querySelector("[data-saas-range]");
        if (rangeButton) { rangeButton.setAttribute("aria-pressed", "false"); rangeButton.innerHTML = "Last 30 days⌄"; }
        payment.querySelectorAll(".saas-chart-axis span").forEach((label, index) => { label.textContent = ["01 JUN", "08 JUN", "15 JUN", "22 JUN", "30 JUN"][index]; });
        payment.querySelectorAll("[data-orders-toggle]").forEach((toggle) => { toggle.setAttribute("aria-expanded", "false"); toggle.textContent = "View all →"; });
        payment.querySelectorAll(".saas-order-extra").forEach((row) => { row.hidden = true; });
      }
      profileDialog.querySelector("[data-site-nav='objects']")?.click();
      const identity = profileDialog.querySelector(".identity-concept");
      identity?.style.removeProperty("--identity-accent");
      identity?.querySelectorAll("[data-identity-swatch]").forEach((chip, index) => { chip.style.backgroundColor = ["#E78360", "#315CA8", "#B9CAE5", "#F3EBDD", "#293A54"][index]; });
      identity?.querySelectorAll("[data-brand-color]").forEach((swatch, index) => swatch.setAttribute("aria-pressed", String(index === 0)));
      identity?.querySelector("[data-typeface-sample]")?.style.removeProperty("font-family");
      const identityTypefaceName = identity?.querySelector("[data-typeface-name]");
      if (identityTypefaceName) identityTypefaceName.textContent = "Instrument Serif · Regular";
      const identityTypefaceButton = identity?.querySelector("[data-typeface-toggle]");
      if (identityTypefaceButton) { identityTypefaceButton.dataset.faceIndex = "0"; identityTypefaceButton.setAttribute("aria-pressed", "false"); }
      const walletBalance = profileDialog.querySelector("[data-wallet-balance]");
      if (walletBalance) walletBalance.innerHTML = "$12,840<span>.50</span>";
      profileDialog.querySelector(".wallet-phone")?.classList.remove("is-card-view");
      profileDialog.querySelector(".wallet-toast")?.classList.remove("is-visible");
      profileDialog.querySelectorAll(".wallet-activity-extra").forEach((row) => { row.hidden = true; });
      const activityToggle = profileDialog.querySelector("[data-wallet-activity-toggle]");
      if (activityToggle) { activityToggle.setAttribute("aria-expanded", "false"); activityToggle.textContent = "See all"; }
      profileDialog.querySelectorAll("[data-saas-nav]").forEach((item) => { const active = item.dataset.saasNav === "overview"; item.classList.toggle("is-current", active); item.setAttribute("aria-current", String(active)); });
      const saasNotice = profileDialog.querySelector("[data-saas-notice]");
      if (saasNotice) { saasNotice.hidden = true; saasNotice.textContent = ""; }
      const campaignToggle = profileDialog.querySelector("[data-ads-campaign-toggle]");
      if (campaignToggle) { campaignToggle.setAttribute("aria-expanded", "false"); campaignToggle.textContent = "View campaign →"; }
      const campaignDetail = profileDialog.querySelector("[data-ads-campaign-detail]");
      if (campaignDetail) campaignDetail.hidden = true;
      const adsButton = profileDialog.querySelector(".ads-date-toggle");
      if (adsButton) {
        adsButton.setAttribute("aria-pressed", "false");
        adsButton.innerHTML = "Last 7 days <b>⌄</b>";
        const ads = adsButton.closest(".ads-concept");
        ads.classList.remove("is-month-view");
        ads.querySelector("[data-ad-spend]").textContent = "$482.60";
        ads.querySelector("[data-ad-roas]").textContent = "3.8×";
        ads.querySelector("[data-ad-clicks]").textContent = "1,284";
        ads.querySelector("[data-ad-chart-total]").textContent = "$1,834.20";
      }
      profileDialog.querySelector(".mini-logo-mark")?.style.removeProperty("--brand-mark-color");
      aboutStickers.forEach((sticker) => {
        sticker.style.removeProperty("--about-drag-x");
        sticker.style.removeProperty("--about-drag-y");
        sticker.classList.remove("is-dragging");
      });
      if (aboutCapabilities[0]) selectAboutCapability(aboutCapabilities[0]);
      setAboutMode("move");
    };

    aboutTools.forEach((button) => {
      button.addEventListener("click", () => {
        const tool = button.dataset.aboutTool;
        if (tool === "move") setAboutMode("move");
        else if (tool === "frame") {
          profileDialog.classList.toggle("show-guides");
          updateAboutTools();
        } else if (tool === "brush") {
          setAboutMode(activeAboutMode === "brush" ? "move" : "brush");
        } else if (tool === "type") {
          setAboutMode(activeAboutMode === "type" ? "move" : "type");
        } else if (tool === "shuffle") {
          cycleAboutFonts();
          cycleBrushPalette();
        } else if (tool === "reset") resetAboutCanvas();
      });
    });

    brushSwatch?.addEventListener("click", cycleBrushPalette);
    brushSwatch?.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      cycleBrushPalette();
    });

    const replayPrototypeDemo = (panel) => {
      if (!panel) return;
      window.clearTimeout(panel.previewDemoTimer);
      panel.classList.remove("is-demoing");
      void panel.offsetWidth;
      panel.classList.add("is-demoing");
      panel.previewDemoTimer = window.setTimeout(() => panel.classList.remove("is-demoing"), 3200);
    };
    const selectAboutCapability = (button, automatic = false) => {
      if (!automatic) stopPrototypePlayback();
      aboutCapabilities.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
        item.tabIndex = active ? 0 : -1;
      });
      const prototype = button.dataset.prototype;
      const panel = prototypePanels.find((item) => item.dataset.prototypePanel === prototype);
      prototypePanels.forEach((item) => { item.hidden = item !== panel; });
      replayPrototypeDemo(panel);
      if (prototypeStage) {
        if (!button.id && prototype) button.id = `capability-tab-${prototype}`;
        if (prototype) prototypeStage.setAttribute("aria-labelledby", button.id);
        prototypeStage.dataset.activePrototype = prototype || "";
        prototypeStage.classList.remove("is-switching");
        void prototypeStage.offsetWidth;
        prototypeStage.classList.add("is-switching");
        window.setTimeout(() => prototypeStage.classList.remove("is-switching"), 460);
      }
      const title = button.querySelector(".capability-tab-copy b")?.textContent.trim() || "Capability";
      const number = button.querySelector(".capability-tab-index")?.textContent.trim() || "";
      if (prototypeName) prototypeName.textContent = title.toUpperCase();
      if (prototypeIndex) prototypeIndex.textContent = `${number} / 06`;
      profileDialog.querySelector(".capability-frame")?.classList.add("has-selection");
      if (aboutSummary) aboutSummary.textContent = button.dataset.summary || "";
    };

    aboutCapabilities.forEach((card) => {
      const title = card.querySelector(".capability-tab-copy b")?.textContent || "Capability";
      card.setAttribute("aria-label", `${title}. Show interactive preview.`);
      card.addEventListener("click", () => selectAboutCapability(card));
      card.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowDown" && event.key !== "ArrowLeft" && event.key !== "ArrowUp") return;
        event.preventDefault();
        const currentIndex = aboutCapabilities.indexOf(card);
        const nextIndex = (currentIndex + ((event.key === "ArrowRight" || event.key === "ArrowDown") ? 1 : -1) + aboutCapabilities.length) % aboutCapabilities.length;
        aboutCapabilities[nextIndex].focus();
        selectAboutCapability(aboutCapabilities[nextIndex]);
      });
    });

    prototypePlayButton?.addEventListener("click", () => {
      if (prototypeInterval) { stopPrototypePlayback(); return; }
      prototypePlayButton.setAttribute("aria-pressed", "true");
      prototypePlayButton.textContent = "Ⅱ Pause";
      prototypeStage?.classList.add("is-playing");
      prototypeInterval = window.setInterval(() => {
        const activeIndex = Math.max(0, aboutCapabilities.findIndex((item) => item.getAttribute("aria-selected") === "true"));
        selectAboutCapability(aboutCapabilities[(activeIndex + 1) % aboutCapabilities.length], true);
      }, 3600);
    });
    prototypeReplayButton?.addEventListener("click", () => {
      const activePanel = prototypePanels.find((panel) => !panel.hidden);
      replayPrototypeDemo(activePanel);
    });
    profileDialog.addEventListener("close", stopPrototypePlayback);

    profileDialog.querySelector(".node-preview-toggle")?.addEventListener("click", (event) => {
      const toggle = event.currentTarget;
      const card = toggle.closest("[data-about-capability]");
      const mobile = card?.classList.toggle("is-mobile-preview") || false;
      toggle.setAttribute("aria-pressed", String(mobile));
      const caption = toggle.querySelector("small");
      if (caption) caption.textContent = mobile ? "Mobile · tap for desktop" : "Desktop · tap for mobile";
    });

    profileDialog.querySelector(".cart-toggle")?.addEventListener("click", (event) => {
      const button = event.currentTarget;
      const added = button.getAttribute("aria-pressed") !== "true";
      const store = button.closest(".store-concept");
      const featuredStock = store?.querySelector('[data-inventory-item="runner"] [data-stock-value]');
      const totalStock = store?.querySelector("[data-stock-total]");
      const stockInline = store?.querySelector("[data-runner-stock-inline]");
      const available = Number(featuredStock?.textContent || 0);
      if (added && available < 1) {
        button.disabled = true;
        store?.querySelector("[data-cart-feedback]") && (store.querySelector("[data-cart-feedback]").textContent = "This colorway just sold out.");
        return;
      }
      button.setAttribute("aria-pressed", String(added));
      button.innerHTML = added ? "Added successfully <span>✓</span>" : "Add to bag <span>↗</span>";
      const bagCount = store?.querySelector("[data-bag-count]");
      if (bagCount) bagCount.textContent = added ? "1" : "0";
      const nextStock = available + (added ? -1 : 1);
      if (featuredStock) featuredStock.textContent = String(nextStock);
      if (stockInline) stockInline.textContent = String(nextStock);
      if (totalStock) totalStock.textContent = String(Number(totalStock.textContent) + (added ? -1 : 1));
      button.closest(".shop-featured")?.classList.toggle("is-added", added);
      const feedback = store?.querySelector("[data-cart-feedback]");
      if (feedback) {
        feedback.textContent = added ? "✓ Added to your bag · ready to ship" : "Fast dispatch · Easy returns";
        feedback.classList.toggle("is-success", added);
      }
    });

    profileDialog.querySelectorAll(".shop-sizes button").forEach((size) => {
      size.addEventListener("click", () => {
        size.parentElement.querySelectorAll("button").forEach((item) => item.classList.toggle("is-size-active", item === size));
      });
    });
    profileDialog.querySelectorAll("[data-site-nav]").forEach((navButton) => {
      navButton.addEventListener("click", () => {
        const site = navButton.closest(".website-concept");
        const views = {
          objects: { kicker: "MADE FOR SLOW MORNINGS", title: "Room to<br><em>feel at home.</em>", description: "Thoughtful pieces for the rituals that make a day yours.", action: "Explore the collection", foot: "Objects with a little more feeling." },
          story: { kicker: "A SMALL STUDIO, WITH A POINT OF VIEW", title: "Made with<br><em>intention.</em>", description: "A thoughtful practice built around craft, useful ideas, and everyday life.", action: "Meet the makers", foot: "Independent by nature. Thoughtful by design." },
          journal: { kicker: "FIELD NOTES / 01", title: "Notes from<br><em>slow living.</em>", description: "Stories about good materials, small rituals, and making room for what matters.", action: "Read the journal", foot: "Field note 01 · On making room." }
        };
        const view = views[navButton.dataset.siteNav];
        if (!site || !view) return;
        site.dataset.siteView = navButton.dataset.siteNav;
        site.querySelectorAll("[data-site-nav]").forEach((item) => {
          const active = item === navButton;
          item.classList.toggle("is-current", active);
          item.setAttribute("aria-current", String(active));
        });
        site.querySelector("[data-site-kicker]").textContent = view.kicker;
        site.querySelector("[data-site-title]").innerHTML = view.title;
        site.querySelector("[data-site-description]").textContent = view.description;
        site.querySelector("[data-site-action]").innerHTML = `${view.action} <b>↗</b>`;
        site.querySelector(".site-foot span:first-child").textContent = view.foot;
        site.querySelector(".site-foot")?.classList.remove("is-note-open");
      });
    });
    profileDialog.querySelector("[data-site-action]")?.addEventListener("click", (event) => {
      const site = event.currentTarget.closest(".website-concept");
      const destinations = { objects: "stores", story: "identity" };
      const target = destinations[site?.dataset.siteView || "objects"];
      if (target) {
        const tab = aboutCapabilities.find((item) => item.dataset.prototype === target);
        if (tab) selectAboutCapability(tab);
      } else {
        const foot = site?.querySelector(".site-foot span:first-child");
        if (foot) { foot.textContent = "Field note opened · On making room"; foot.closest(".site-foot")?.classList.add("is-note-open"); }
      }
    });
    profileDialog.querySelector("[data-site-bag]")?.addEventListener("click", () => {
      const storeTab = aboutCapabilities.find((item) => item.dataset.prototype === "stores");
      if (!storeTab) return;
      selectAboutCapability(storeTab);
      profileDialog.querySelector("[data-shop-bag]")?.click();
    });
    profileDialog.querySelector("[data-shop-bag]")?.addEventListener("click", (event) => {
      const button = event.currentTarget;
      const store = button.closest(".store-concept");
      const open = button.getAttribute("aria-expanded") !== "true";
      const count = Number(store?.querySelector("[data-bag-count]")?.textContent || 0);
      button.setAttribute("aria-expanded", String(open));
      store?.classList.toggle("is-bag-open", open);
      const feedback = store?.querySelector("[data-cart-feedback]");
      if (feedback) {
        feedback.textContent = open ? (count ? "Your bag · 1 Cloudline Runner · $84" : "Your bag is empty · add the Cloudline Runner to start.") : (count ? "✓ Added to your bag · ready to ship" : "Fast dispatch · Easy returns");
        feedback.classList.toggle("is-success", open && count > 0);
      }
    });

    profileDialog.querySelectorAll("[data-brand-color]").forEach((swatch) => {
      swatch.addEventListener("click", () => {
        const specimen = swatch.closest(".identity-concept");
        const color = swatch.dataset.brandColor;
        const palettes = [
          ["#E78360", "#315CA8", "#B9CAE5", "#F3EBDD", "#293A54"],
          ["#315CA8", "#E78360", "#8FB0DE", "#EAD8B8", "#24354A"],
          ["#567D70", "#E78360", "#C4D0B8", "#E8D9BD", "#2E433F"]
        ];
        const paletteIndex = Array.from(swatch.parentElement.children).indexOf(swatch);
        const palette = palettes[paletteIndex] || palettes[0];
        specimen?.style.setProperty("--identity-accent", color);
        specimen?.querySelectorAll("[data-identity-swatch]").forEach((chip, index) => { chip.style.backgroundColor = palette[index]; });
        swatch.parentElement.querySelectorAll("[data-brand-color]").forEach((item) => item.setAttribute("aria-pressed", String(item === swatch)));
      });
    });

    profileDialog.querySelector("[data-typeface-toggle]")?.addEventListener("click", (event) => {
      const button = event.currentTarget;
      const identity = button.closest(".identity-concept");
      const faces = [
        { family: '"Instrument Serif", Georgia, serif', label: "Instrument Serif · Regular" },
        { family: '"Plus Jakarta Sans", Arial, sans-serif', label: "Plus Jakarta Sans · Medium" },
        { family: '"JetBrains Mono", monospace', label: "JetBrains Mono · Regular" }
      ];
      const index = (Number(button.dataset.faceIndex || 0) + 1) % faces.length;
      button.dataset.faceIndex = String(index);
      identity?.querySelector(".identity-logo-lockup h3")?.style.setProperty("font-family", faces[index].family);
      identity?.querySelector("[data-typeface-sample]")?.style.setProperty("font-family", faces[index].family);
      const label = identity?.querySelector("[data-typeface-name]");
      if (label) label.textContent = faces[index].label;
      button.setAttribute("aria-pressed", String(index !== 0));
    });

    profileDialog.querySelector(".saas-paid-button")?.addEventListener("click", (event) => {
      const button = event.currentTarget;
      const panel = button.closest(".payment-concept");
      panel.classList.add("is-paid");
      panel.querySelector("[data-saas-status]").textContent = "Paid just now";
      panel.querySelector("[data-saas-feedback]").textContent = "Payment received. Books updated automatically.";
      button.innerHTML = "Payment successful <span>✓</span>";
      button.disabled = true;
      panel.querySelector(".saas-invoice-card")?.classList.add("is-paid");
      const rowStatus = panel.querySelector(".saas-recent .is-processing");
      if (rowStatus) { rowStatus.className = "is-paid"; rowStatus.textContent = "Paid"; }
      const revenue = panel.querySelector(".saas-stats article b");
      if (revenue) revenue.textContent = "$50,690";
    });

    const showSaasNotice = (panel, message) => {
      const notice = panel?.querySelector("[data-saas-notice]");
      if (!notice) return;
      notice.textContent = message;
      notice.hidden = !message;
    };
    profileDialog.querySelectorAll("[data-saas-nav]").forEach((navButton) => {
      navButton.addEventListener("click", () => {
        const dashboard = navButton.closest(".payment-concept");
        const view = navButton.dataset.saasNav;
        dashboard.querySelectorAll("[data-saas-nav]").forEach((item) => {
          const active = item === navButton;
          item.classList.toggle("is-current", active);
          item.setAttribute("aria-current", String(active));
        });
        if (view === "inventory") {
          const storeTab = aboutCapabilities.find((item) => item.dataset.prototype === "stores");
          if (storeTab) selectAboutCapability(storeTab);
          return;
        }
        let destination;
        if (view === "overview") destination = dashboard.querySelector(".saas-welcome");
        if (view === "orders" || view === "customers") {
          destination = dashboard.querySelector(".saas-recent");
          const ordersToggle = destination?.querySelector("[data-orders-toggle]");
          if (ordersToggle?.getAttribute("aria-expanded") !== "true") ordersToggle?.click();
          if (view === "customers") showSaasNotice(dashboard, "Customer activity · 4 sample accounts across recent orders.");
          else showSaasNotice(dashboard, "Latest orders · showing all sample orders.");
        }
        if (view === "payments") destination = dashboard.querySelector(".saas-invoice-card");
        if (!destination) return;
        destination.tabIndex = -1;
        destination.scrollIntoView({ behavior: "smooth", block: "center" });
        destination.focus({ preventScroll: true });
      });
    });
    profileDialog.querySelector("[data-saas-notifications]")?.addEventListener("click", (event) => {
      const panel = event.currentTarget.closest(".payment-concept");
      const notice = panel?.querySelector("[data-saas-notice]");
      const wasVisible = notice && !notice.hidden;
      showSaasNotice(panel, wasVisible ? "" : "You’re all caught up · no new alerts.");
    });
    profileDialog.querySelector("[data-saas-new-order]")?.addEventListener("click", () => {
      const storeTab = aboutCapabilities.find((item) => item.dataset.prototype === "stores");
      if (!storeTab) return;
      selectAboutCapability(storeTab);
      profileDialog.querySelector(".cart-toggle")?.focus({ preventScroll: true });
    });
    profileDialog.querySelector("[data-saas-range]")?.addEventListener("click", (event) => {
      const button = event.currentTarget;
      const weekly = button.getAttribute("aria-pressed") !== "true";
      const panel = button.closest(".payment-concept");
      button.setAttribute("aria-pressed", String(weekly));
      button.innerHTML = weekly ? "Last 7 days⌄" : "Last 30 days⌄";
      panel.classList.toggle("is-week-view", weekly);
      panel.querySelector("[data-saas-range-caption]").textContent = weekly ? "Daily revenue · last 7 days" : "Steady growth across the month";
      panel.querySelector("[data-saas-revenue]").textContent = weekly ? "$12,840" : "$48,290";
      panel.querySelector("[data-saas-revenue-caption]").textContent = weekly ? "across the last 7 days" : "compared to last month";
      panel.querySelector("[data-saas-target]").textContent = weekly ? "Target $12k" : "Target $45k";
      panel.querySelectorAll(".saas-chart-axis span").forEach((label, index) => {
        label.textContent = (weekly ? ["10 JUN", "12 JUN", "14 JUN", "16 JUN", "17 JUN"] : ["01 JUN", "08 JUN", "15 JUN", "22 JUN", "30 JUN"])[index];
      });
    });
    profileDialog.querySelector("[data-orders-toggle]")?.addEventListener("click", (event) => {
      const button = event.currentTarget;
      const expanded = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(expanded));
      button.textContent = expanded ? "Show less ↑" : "View all →";
      button.closest(".saas-recent").querySelectorAll(".saas-order-extra").forEach((row) => { row.hidden = !expanded; });
      showSaasNotice(button.closest(".payment-concept"), expanded ? "Showing all four recent orders." : "Showing the two newest orders.");
    });

    const walletToast = profileDialog.querySelector(".wallet-toast");
    let walletToastTimer;
    profileDialog.querySelectorAll("[data-wallet-action]").forEach((action) => {
      action.addEventListener("click", () => {
        const phone = action.closest(".wallet-phone");
        const actionName = action.dataset.walletAction;
        if (actionName === "Send") {
          const balance = phone.querySelector("[data-wallet-balance]");
          if (balance) balance.innerHTML = "$12,795<span>.50</span>";
          walletToast.textContent = "Transfer sent · $45.00";
        } else if (actionName === "Request") walletToast.textContent = "Payment request ready to share";
        else if (actionName === "Cards") {
          phone.classList.toggle("is-card-view");
          walletToast.textContent = phone.classList.contains("is-card-view") ? "Your cards are ready" : "Back to your overview";
        } else walletToast.textContent = "Your money, all in one place";
        walletToast.classList.add("is-visible");
        window.clearTimeout(walletToastTimer);
        walletToastTimer = window.setTimeout(() => walletToast.classList.remove("is-visible"), 1900);
      });
    });

    profileDialog.querySelector(".ads-date-toggle")?.addEventListener("click", (event) => {
      const button = event.currentTarget;
      const monthly = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(monthly));
      button.innerHTML = monthly ? "Last 30 days <b>⌄</b>" : "Last 7 days <b>⌄</b>";
      const panel = button.closest(".ads-concept");
      panel.classList.toggle("is-month-view", monthly);
      panel.querySelector("[data-ad-spend]").textContent = monthly ? "$1,840.20" : "$482.60";
      panel.querySelector("[data-ad-roas]").textContent = monthly ? "4.2×" : "3.8×";
      panel.querySelector("[data-ad-clicks]").textContent = monthly ? "5,642" : "1,284";
      panel.querySelector("[data-ad-chart-total]").textContent = monthly ? "$7,728.84" : "$1,834.20";
    });
    profileDialog.querySelector("[data-wallet-activity-toggle]")?.addEventListener("click", (event) => {
      const button = event.currentTarget;
      const expanded = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(expanded));
      button.textContent = expanded ? "Show less" : "See all";
      button.closest(".wallet-activity").querySelectorAll(".wallet-activity-extra").forEach((row) => { row.hidden = !expanded; });
      walletToast.textContent = expanded ? "Showing all recent activity" : "Showing latest activity";
      walletToast.classList.add("is-visible");
      window.clearTimeout(walletToastTimer);
      walletToastTimer = window.setTimeout(() => walletToast.classList.remove("is-visible"), 1900);
    });
    profileDialog.querySelector("[data-ads-campaign-toggle]")?.addEventListener("click", (event) => {
      const button = event.currentTarget;
      const detail = button.closest(".ads-concept").querySelector("[data-ads-campaign-detail]");
      const expanded = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(expanded));
      button.textContent = expanded ? "Hide details ↑" : "View campaign →";
      detail.hidden = !expanded;
      if (expanded) detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    profileDialog.querySelector(".route-replay")?.addEventListener("click", (event) => {
      event.stopPropagation();
      const button = event.currentTarget;
      const preview = button.closest(".routing-preview");
      const steps = Array.from(preview?.querySelectorAll("[data-route-step]") || []);
      if (!preview || !steps.length) return;
      clearInterval(preview.routeTimer);
      steps.forEach((step) => step.classList.remove("is-route-active", "is-route-done"));
      preview.classList.add("is-running");
      button.disabled = true;
      button.setAttribute("aria-label", "Order automation running");
      let index = 0;
      const advance = () => {
        if (index > 0) steps[index - 1].classList.replace("is-route-active", "is-route-done");
        if (index < steps.length) steps[index++].classList.add("is-route-active");
        else {
          clearInterval(preview.routeTimer);
          preview.classList.remove("is-running");
          button.disabled = false;
          button.setAttribute("aria-label", "Run order automation again");
        }
      };
      advance();
      preview.routeTimer = window.setInterval(advance, 650);
    });

    const logoTooltip = document.createElement("div");
    logoTooltip.className = "tool-marquee-tooltip";
    logoTooltip.id = "tool-marquee-tooltip";
    logoTooltip.hidden = true;
    logoTooltip.setAttribute("role", "tooltip");
    profileDialog.append(logoTooltip);
    const hideLogoTooltip = () => { logoTooltip.hidden = true; };
    profileDialog.querySelectorAll(".tool-marquee .tool-pill[data-tooltip]").forEach((tile) => {
      tile.setAttribute("aria-describedby", logoTooltip.id);
      const showLogoTooltip = () => {
        logoTooltip.textContent = tile.dataset.tooltip || tile.getAttribute("aria-label") || "";
        logoTooltip.hidden = false;
        const bounds = tile.getBoundingClientRect();
        const width = Math.min(220, window.innerWidth - 16);
        const left = Math.max(8, Math.min(window.innerWidth - width - 8, bounds.left + bounds.width / 2 - width / 2));
        logoTooltip.style.left = `${left}px`;
        logoTooltip.style.top = `${Math.max(8, bounds.top - logoTooltip.offsetHeight - 8)}px`;
      };
      tile.addEventListener("pointerenter", showLogoTooltip);
      tile.addEventListener("focus", showLogoTooltip);
      tile.addEventListener("pointerleave", () => { if (!tile.matches(":focus")) hideLogoTooltip(); });
      tile.addEventListener("blur", () => { if (!tile.matches(":hover")) hideLogoTooltip(); });
    });
    profileDialog.addEventListener("scroll", hideLogoTooltip, { passive: true });
    window.addEventListener("resize", hideLogoTooltip, { passive: true });

    const gestureToggle = profileDialog.querySelector(".gesture-toggle");
    gestureToggle?.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      gestureToggle.setPointerCapture(event.pointerId);
      gestureToggle.dataset.dragPointer = String(event.pointerId);
      gestureToggle.dataset.dragStart = String(event.clientX);
      gestureToggle.dataset.dragOffset = gestureToggle.getAttribute("aria-pressed") === "true" ? "17" : "0";
    });
    gestureToggle?.addEventListener("pointermove", (event) => {
      if (gestureToggle.dataset.dragPointer !== String(event.pointerId)) return;
      const delta = Math.max(0, Math.min(17, Number(gestureToggle.dataset.dragOffset) + event.clientX - Number(gestureToggle.dataset.dragStart)));
      if (delta > 2) gestureToggle.querySelector("i")?.style.setProperty("transform", `translateX(${delta}px)`);
    });
    gestureToggle?.addEventListener("pointerup", (event) => {
      if (gestureToggle.dataset.dragPointer !== String(event.pointerId)) return;
      const bounds = gestureToggle.getBoundingClientRect();
      const active = event.clientX >= bounds.left + bounds.width / 2;
      gestureToggle.setAttribute("aria-pressed", String(active));
      gestureToggle.closest(".gesture-preview")?.classList.toggle("is-active", active);
      gestureToggle.querySelector("i")?.style.removeProperty("transform");
      delete gestureToggle.dataset.dragPointer;
      delete gestureToggle.dataset.dragStart;
      delete gestureToggle.dataset.dragOffset;
      gestureToggle.dataset.dragHandled = "true";
    });
    gestureToggle?.addEventListener("pointercancel", () => {
      gestureToggle.querySelector("i")?.style.removeProperty("transform");
      delete gestureToggle.dataset.dragPointer;
      delete gestureToggle.dataset.dragStart;
      delete gestureToggle.dataset.dragOffset;
    });
    gestureToggle?.addEventListener("click", (event) => {
      if (gestureToggle.dataset.dragHandled) {
        delete gestureToggle.dataset.dragHandled;
        return;
      }
      const toggle = event.currentTarget;
      const active = toggle.getAttribute("aria-pressed") !== "true";
      toggle.setAttribute("aria-pressed", String(active));
      toggle.closest(".gesture-preview")?.classList.toggle("is-active", active);
    });

    profileDialog.querySelector(".campaign-next")?.addEventListener("click", (event) => {
      const metrics = ["3.8× ROAS", "4.2% CTR", "140+ Leads"];
      const label = event.currentTarget.closest(".campaign-preview")?.querySelector("[data-campaign-metric]");
      if (!label) return;
      const index = metrics.indexOf(label.dataset.metric || "3.8× ROAS");
      label.dataset.metric = metrics[(index + 1) % metrics.length];
      label.textContent = label.dataset.metric;
    });

    editableElements.forEach((element) => {
      element.addEventListener("input", () => aboutHighlights.forEach(measureHighlight));
    });
    if (window.ResizeObserver) {
      const highlightObserver = new ResizeObserver(() => aboutHighlights.forEach(measureHighlight));
      aboutHighlights.forEach((element) => highlightObserver.observe(element));
    }

    const updateDrawViewBox = () => {
      if (!drawLayer) return;
      drawLayer.setAttribute("viewBox", `0 0 ${aboutArtboard.clientWidth} ${aboutArtboard.clientHeight}`);
    };
    updateDrawViewBox();
    window.addEventListener("resize", updateDrawViewBox, { passive: true });

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const overlaps = (first, second, padding = 12) =>
      first.left < second.right + padding &&
      first.right > second.left - padding &&
      first.top < second.bottom + padding &&
      first.bottom > second.top - padding;

    aboutStickers.forEach((sticker, index) => {
      const label = document.createElement("span");
      label.className = "about-sticker-label";
      label.textContent = `❖ ${sticker.dataset.aboutComponent || `sticker_${index + 1}`}`;
      label.hidden = true;
      aboutArtboard.append(label);
      const placeLabel = () => {
        const bounds = sticker.getBoundingClientRect();
        const boardBounds = aboutArtboard.getBoundingClientRect();
        label.style.left = `${bounds.left - boardBounds.left}px`;
        label.style.top = `${bounds.top - boardBounds.top - 18}px`;
      };
      sticker.addEventListener("pointerenter", () => {
        placeLabel();
        label.hidden = false;
      });
      sticker.addEventListener("pointerleave", () => {
        if (!activeStickerDrag || activeStickerDrag.sticker !== sticker) label.hidden = true;
      });
      sticker.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || activeAboutMode !== "move" || activeStickerDrag) return;
        const bounds = sticker.getBoundingClientRect();
        sticker.setPointerCapture(event.pointerId);
        sticker.classList.add("is-dragging");
        activeStickerDrag = {
          sticker,
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          bounds,
          originalX: Number.parseFloat(sticker.style.getPropertyValue("--about-drag-x")) || 0,
          originalY: Number.parseFloat(sticker.style.getPropertyValue("--about-drag-y")) || 0
        };
        event.preventDefault();
      });
    });

    aboutArtboard.addEventListener("pointermove", (event) => {
      const boardBounds = aboutArtboard.getBoundingClientRect();
      const cursorPositions = [
        [boardBounds.left + 8, boardBounds.top + 390],
        [boardBounds.right - 116, boardBounds.top + 390]
      ];
      aboutCursors.forEach((cursor, index) => {
        const [x, y] = cursorPositions[index] || cursorPositions[0];
        cursor.style.setProperty("--cursor-x", `${x}px`);
        cursor.style.setProperty("--cursor-y", `${y}px`);
      });

      if (activeStickerDrag && event.pointerId === activeStickerDrag.pointerId) {
        const { sticker, bounds, startX, startY, originalX, originalY } = activeStickerDrag;
        const panelTop = aboutArtboard.querySelector(".about-panels")?.getBoundingClientRect().top ?? boardBounds.bottom;
        const minLeft = boardBounds.left + 44;
        const maxLeft = Math.max(minLeft, boardBounds.right - bounds.width - 44);
        const minTop = boardBounds.top + 96;
        const maxTop = Math.max(
          minTop,
          Math.min(boardBounds.bottom - bounds.height - 44, panelTop - bounds.height - 8)
        );
        const nextLeft = Math.max(minLeft, Math.min(maxLeft, bounds.left + event.clientX - startX));
        const nextTop = Math.max(minTop, Math.min(maxTop, bounds.top + event.clientY - startY));
        const dx = nextLeft - bounds.left;
        const dy = nextTop - bounds.top;
        sticker.style.setProperty("--about-drag-x", `${originalX + dx}px`);
        sticker.style.setProperty("--about-drag-y", `${originalY + dy}px`);
        const label = sticker.parentElement?.querySelector(".about-sticker-label") ||
          Array.from(aboutArtboard.querySelectorAll(".about-sticker-label")).find((item) => item.textContent.endsWith(sticker.dataset.aboutComponent || ""));
        if (label) {
          const rect = sticker.getBoundingClientRect();
          label.style.left = `${rect.left - boardBounds.left}px`;
          label.style.top = `${rect.top - boardBounds.top - 18}px`;
          label.hidden = false;
        }
      }

      if (activeDrawing && event.pointerId === activeDrawing.pointerId) {
        const x = event.clientX - boardBounds.left;
        const y = event.clientY - boardBounds.top;
        activeDrawing.path.setAttribute("d", `${activeDrawing.path.getAttribute("d")} L ${x.toFixed(1)} ${y.toFixed(1)}`);
      }
    });

    const finishAboutStickerDrag = (event) => {
      if (!activeStickerDrag || event.pointerId !== activeStickerDrag.pointerId) return;
      const { sticker, originalX, originalY } = activeStickerDrag;
      const target = sticker.getBoundingClientRect();
      const blockers = Array.from(aboutArtboard.querySelectorAll(".about-header, .about-intro, .about-panels"))
        .map((item) => item.getBoundingClientRect());
      const otherStickers = aboutStickers.filter((item) => item !== sticker).map((item) => item.getBoundingClientRect());
      if ([...blockers, ...otherStickers].some((rect) => overlaps(target, rect, 12))) {
        sticker.style.setProperty("--about-drag-x", `${originalX}px`);
        sticker.style.setProperty("--about-drag-y", `${originalY}px`);
      }
      sticker.classList.remove("is-dragging");
      sticker.releasePointerCapture?.(event.pointerId);
      const label = Array.from(aboutArtboard.querySelectorAll(".about-sticker-label"))
        .find((item) => item.textContent.endsWith(sticker.dataset.aboutComponent || ""));
      if (label) label.hidden = true;
      activeStickerDrag = null;
    };

    aboutArtboard.addEventListener("pointerup", finishAboutStickerDrag);
    aboutArtboard.addEventListener("pointercancel", finishAboutStickerDrag);

    aboutArtboard.addEventListener("pointerdown", (event) => {
      if (
        activeAboutMode !== "brush" ||
        event.button !== 0 ||
        event.target.closest(".about-header, .about-dock, .about-sticker, .about-capability, .tool-pill")
      ) return;
      const bounds = aboutArtboard.getBoundingClientRect();
      updateDrawViewBox();
      const path = document.createElementNS(svgNamespace, "path");
      path.setAttribute("d", `M ${(event.clientX - bounds.left).toFixed(1)} ${(event.clientY - bounds.top).toFixed(1)}`);
      path.setAttribute("stroke", brushPalette[brushIndex].ink);
      path.setAttribute("stroke-width", "7");
      path.setAttribute("opacity", ".72");
      drawGroup?.append(path);
      activeDrawing = { pointerId: event.pointerId, path };
      profileDialog.classList.add("has-drawings");
      aboutArtboard.setPointerCapture(event.pointerId);
      event.preventDefault();
    });

    const finishDrawing = (event) => {
      if (!activeDrawing || event.pointerId !== activeDrawing.pointerId) return;
      activeDrawing = null;
      aboutArtboard.releasePointerCapture?.(event.pointerId);
    };
    aboutArtboard.addEventListener("pointerup", finishDrawing);
    aboutArtboard.addEventListener("pointercancel", finishDrawing);

    aboutArtboard.addEventListener("pointerleave", () => {
      aboutCursors.forEach((cursor) => {
        cursor.style.setProperty("--cursor-x", "-200px");
        cursor.style.setProperty("--cursor-y", "-200px");
      });
    });

    updateAboutTools();
  }
})();
