/**
 * Handles the JSON export for the network topology.
 * @param {Object} topology - The network topology object to export (e.g., devices and cables).
 * @param {string} [filename="network-topology.json"] - The desired file name.
 */
export const exportTopologyJSON = (topology, filename = "network-topology.json") => {
  try {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(topology, null, 2));
    const downloadAnchorNode = document.createElement("a");
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", filename);
    document.body.appendChild(downloadAnchorNode); // required for firefox
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  } catch (err) {
    console.error("Failed to export JSON:", err);
  }
};
