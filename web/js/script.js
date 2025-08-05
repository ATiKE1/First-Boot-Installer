document.addEventListener("DOMContentLoaded", () => {
  const appNameInput = document.getElementById("appName")
  const downloadUrlInput = document.getElementById("downloadUrl")
  const installArgsInput = document.getElementById("installArgs")
  const addAppBtn = document.getElementById("addAppBtn")
  const installAllBtn = document.getElementById("installAllBtn")
  const applicationsList = document.getElementById("applicationsList")
  const emptyList = document.getElementById("emptyList")
  const emptyAlert = document.getElementById("emptyAlert")
  const appCount = document.getElementById("appCount")
  const dragHint = document.getElementById("dragHint")

  const resetStatusesBtn = document.getElementById("resetStatusesBtn")
  resetStatusesBtn.className = "vscode-btn px-4 py-2"

  let applications = []
  let isInstalling = false

  addAppBtn.addEventListener("click", addApplication)
  installAllBtn.addEventListener("click", installAll)
  resetStatusesBtn.addEventListener("click", async () => {
    await eel.reset_all_statuses()();
    await fetchApplications();
    showToast("Statuses reset", "All program statuses have been reset", "success");
  });

  async function addApplication() {
    const name = appNameInput.value.trim()
    const downloadUrl = downloadUrlInput.value.trim()
    const installArgs = installArgsInput.value.trim()

    if (!name || !downloadUrl) {
      showToast("Error", "Name and download URL are required", "error")
      return
    }

    const priority = applications.length > 0 ? Math.max(...applications.map(a => a.priority || 0)) + 1 : 1
    await eel.add_program(name, downloadUrl, installArgs, priority)()
    await fetchApplications()
    resetForm()
    showToast("Application added", `${name} added to the installation list`, "success")
  }

  async function removeApplication(id) {
    const app = applications.find(a => a.id === id || a.name === id)
    if (!app) return
    await eel.remove_program(app.name)()
    await fetchApplications()
  }

  async function installAll() {
    if (applications.length === 0) {
      showToast("No applications", "Add applications for installation", "error")
      return
    }
    isInstalling = true
    updateUI()
    await eel.run_installer()()
    isInstalling = false
    showToast("Completed", "Installer has finished its work", "success")
    await fetchApplications()
    updateUI()
  }

  async function fetchApplications() {
    const result = await eel.get_programs()()
    applications = result.map((p) => ({
      id: p.name,
      name: p.name,
      downloadUrl: p.source,
      installArgs: p.install_args,
      priority: p.priority,
      status: p.status || "pending"
    }))
    applications.sort((a, b) => (a.priority || 0) - (b.priority || 0))
    updateUI()
  }

  function updateUI() {
    appCount.textContent = applications.length
    if (applications.length === 0) {
      emptyList.style.display = "block"
      emptyAlert.style.display = "block"
      dragHint.classList.add("hidden")
      installAllBtn.disabled = true
    } else {
      emptyList.style.display = "none"
      emptyAlert.style.display = "none"
      dragHint.classList.remove("hidden")
      installAllBtn.disabled = isInstalling
    }
    if (isInstalling) {
      installAllBtn.innerHTML = `
        <i class="fas fa-spinner animate-spin mr-2"></i>
        Installation...
      `
    } else {
      installAllBtn.innerHTML = `
        <i class="fas fa-download mr-2"></i>
        Install all
      `
    }
    installAllBtn.className = "vscode-btn px-4 py-2"
    addAppBtn.className = "vscode-btn px-4 py-2"
    renderApplicationsList()
  }

  function renderApplicationsList() {
    const items = applicationsList.querySelectorAll(".app-item")
    items.forEach((item) => item.remove())
    applications.forEach((app, index) => {
      const appElement = createAppElement(app, index)
      applicationsList.appendChild(appElement)
    })
    setupDragAndDrop()
  }

  function createAppElement(app, index) {
    const appElement = document.createElement("div")
    appElement.className = "app-item vscode-card vscode-shadow p-4 mb-4"
    appElement.draggable = !isInstalling
    appElement.dataset.id = app.id
    appElement.dataset.index = index
    let statusBadge = ""
    switch (app.status) {
      case "pending":
        statusBadge = `<span class="vscode-badge">Pending</span>`
        break
      case "installing":
        statusBadge = `<span class="vscode-badge installing"><i class="fas fa-spinner animate-spin mr-1"></i>Installation</span>`
        break
      case "completed":
        statusBadge = `<span class="vscode-badge completed"><i class="fas fa-check mr-1"></i>Installed</span>`
        break
      case "failed":
        statusBadge = `<span class="vscode-badge failed">Error</span>`
        break
    }
    appElement.innerHTML = `
      <div class="flex items-center justify-between">
        <div class="flex items-center space-x-4">
          <div class="cursor-grab">
            <i class="fas fa-arrows-alt-v text-gray-500"></i>
          </div>
          <div>
            <div class="font-medium">${app.name}</div>
            <div class="text-sm text-gray-500 truncate max-w-xs">${app.downloadUrl}</div>
            ${app.installArgs ? `<div class="vscode-arg mt-1">Arguments: ${app.installArgs}</div>` : ""}
          </div>
        </div>
        <div class="flex items-center space-x-2">
          ${statusBadge}
          <button class="remove-btn text-gray-400 hover:text-red-400 p-1 transition" ${isInstalling ? "disabled" : ""}>
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </div>
    `
    const removeBtn = appElement.querySelector(".remove-btn")
    removeBtn.addEventListener("click", () => {
      if (!isInstalling) {
        removeApplication(app.id)
      }
    })
    return appElement
  }

  function setupDragAndDrop() {
    const appItems = document.querySelectorAll(".app-item")
    appItems.forEach((item) => {
      item.addEventListener("dragstart", handleDragStart)
      item.addEventListener("dragover", handleDragOver)
      item.addEventListener("dragenter", handleDragEnter)
      item.addEventListener("dragleave", handleDragLeave)
      item.addEventListener("drop", handleDrop)
      item.addEventListener("dragend", handleDragEnd)
    })
  }

  let draggedItem = null
  function handleDragStart(e) {
    if (isInstalling) return
    draggedItem = this
    this.classList.add("dragging")
    e.dataTransfer.effectAllowed = "move"
    e.dataTransfer.setData("text/plain", "")
  }
  function handleDragOver(e) {
    if (e.preventDefault) {
      e.preventDefault()
    }
    e.dataTransfer.dropEffect = "move"
    return false
  }
  function handleDragEnter(e) {
    this.classList.add("drag-over")
  }
  function handleDragLeave(e) {
    this.classList.remove("drag-over")
  }
  function handleDrop(e) {
    e.stopPropagation()
    if (draggedItem !== this) {
      const fromIndex = Number.parseInt(draggedItem.dataset.index)
      const toIndex = Number.parseInt(this.dataset.index)
      const [movedItem] = applications.splice(fromIndex, 1)
      applications.splice(toIndex, 0, movedItem)
      
      applications.forEach((app, idx) => {
        eel.edit_program(app.name, app.name, app.downloadUrl, app.installArgs, idx + 1)()
      })
      fetchApplications()
    }
    return false
  }
  function handleDragEnd(e) {
    const appItems = document.querySelectorAll(".app-item")
    appItems.forEach((item) => {
      item.classList.remove("dragging")
      item.classList.remove("drag-over")
    })
    draggedItem = null
  }
  function resetForm() {
    appNameInput.value = ""
    downloadUrlInput.value = ""
    installArgsInput.value = ""
    appNameInput.focus()
  }
  function showToast(title, message, type = "info") {
    const toast = document.createElement("div")
    toast.className = "toast" + (type === "error" ? " error" : type === "success" ? " success" : "")
    toast.innerHTML = `
      <div style="flex:1;min-width:0;">
        <div class="toast-title">${title}</div>
        <div style="font-size:14px;opacity:0.92;word-break:break-word;">${message}</div>
      </div>
      <button class="toast-close" title="Close">&times;</button>
    `
    document.body.appendChild(toast)
    setTimeout(() => {
      toast.classList.add("show")
    }, 10)
    const closeBtn = toast.querySelector(".toast-close")
    closeBtn.addEventListener("click", () => {
      toast.classList.remove("show")
      setTimeout(() => {
        if (document.body.contains(toast)) document.body.removeChild(toast)
      }, 300)
    })
    setTimeout(() => {
      if (document.body.contains(toast)) {
        toast.classList.remove("show")
        setTimeout(() => {
          if (document.body.contains(toast)) document.body.removeChild(toast)
        }, 300)
      }
    }, 5000)
  }
  eel.expose(update_app_status);
  function update_app_status(name, status) {
    const app = applications.find(a => a.name === name);
    if (app) {
      app.status = status;
      updateUI();
    }
  }
  fetchApplications()
})
