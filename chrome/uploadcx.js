// uploadcx.js

function addUploadCxDownloadButtons() {
  // Find the table. We look for the main table that contains "Name" in the header.
  const tables = document.querySelectorAll('table');
  let targetTable = null;
  let headerRow = null;

  for (const table of tables) {
    const rows = table.querySelectorAll('tr');
    for (const row of rows) {
       // Look for "Name", "Size", "Upload" or similar
       const text = row.textContent;
       if (text.includes('Name') && text.includes('Size') && text.includes('Upload')) {
         targetTable = table;
         headerRow = row;
         break;
       }
    }
    if (targetTable) break;
  }

  if (!targetTable || !headerRow) return;

  // Add "Download All" button at the top if not exists
  if (!document.getElementById('pts-download-all-btn')) {
      const container = document.createElement('div');
      container.style.marginBottom = '10px';
      container.style.textAlign = 'right';
      
      const btn = document.createElement('button');
      btn.id = 'pts-download-all-btn';
      btn.textContent = 'Download All Visible Torrents';
      btn.style.padding = '8px 15px';
      btn.style.backgroundColor = '#e74c3c';
      btn.style.color = 'white';
      btn.style.border = 'none';
      btn.style.borderRadius = '4px';
      btn.style.cursor = 'pointer';
      btn.style.fontWeight = 'bold';
      
      btn.onclick = () => {
          const downloadLinks = document.querySelectorAll('.pts-dl-cell a');
          if (downloadLinks.length === 0) {
              alert('No download links found.');
              return;
          }
          
          if (!confirm(`Are you sure you want to download ${downloadLinks.length} torrents?`)) return;
          
          let delay = 0;
          downloadLinks.forEach(link => {
              setTimeout(() => {
                  // Simulate click
                  link.click();
              }, delay);
              delay += 500; // 500ms delay between downloads to prevent choking
          });
      };
      
      // Insert before table
      targetTable.parentNode.insertBefore(container, targetTable);
      container.appendChild(btn);
  }

  // Check if we already added the header
  if (!headerRow.querySelector('.pts-dl-header')) {
    const dlHeader = document.createElement('th');
    dlHeader.className = 'pts-dl-header';
    dlHeader.textContent = 'DL';
    dlHeader.style.textAlign = 'center';
    // Insert at the beginning of the row
    headerRow.insertBefore(dlHeader, headerRow.firstElementChild);
  }

  // Process rows
  const rows = targetTable.querySelectorAll('tr');
  rows.forEach(row => {
    // Skip header row
    if (row === headerRow) return;
    
    if (row.querySelector('.pts-dl-cell')) return;

    // Check if row has tds (is content)
    if (!row.querySelector('td')) return;

    // Find the torrent link in this row to extract ID
    // usually in the 'Name' column which is now the 2nd column if we prepended, or 1st if we haven't processed yet.
    // We just search the whole row for the link.
    const link = row.querySelector('a[href*="/torrents/"]');
    
    if (link) {
      const href = link.getAttribute('href');
      const match = href.match(/\/torrents\/(?:view\/)?(\d+)/);

      if (match && match[1]) {
        const id = match[1];
        const downloadUrl = `https://upload.cx/torrents/download/${id}`;

        const dlCell = document.createElement('td');
        dlCell.className = 'pts-dl-cell';
        dlCell.style.textAlign = 'center';
        
        // Try to align vertically
        dlCell.style.verticalAlign = 'middle';

        const downloadBtn = document.createElement('a');
        downloadBtn.href = downloadUrl;
        downloadBtn.innerHTML = '&#x2b07;'; // Down arrow
        downloadBtn.title = 'Download';
        downloadBtn.className = 'pts-download-link'; // Class for selecting
        downloadBtn.style.color = '#e74c3c';
        downloadBtn.style.fontWeight = 'bold';
        downloadBtn.style.textDecoration = 'none';
        downloadBtn.style.fontSize = '1.2em';

        dlCell.appendChild(downloadBtn);

        // Insert at the beginning of the row
        row.insertBefore(dlCell, row.firstElementChild);
      } else {
         // If no link found, insert empty cell to maintain structure
         const emptyCell = document.createElement('td');
         emptyCell.className = 'pts-dl-cell';
         row.insertBefore(emptyCell, row.firstElementChild);
      }
    } else {
        // No link found in row, still need to add cell if we added header
        const emptyCell = document.createElement('td');
        emptyCell.className = 'pts-dl-cell';
        row.insertBefore(emptyCell, row.firstElementChild);
    }
  });
}

// Run immediately
addUploadCxDownloadButtons();

// Use MutationObserver to handle dynamic content
const observer = new MutationObserver((mutations) => {
  addUploadCxDownloadButtons();
});

observer.observe(document.body, {
  childList: true,
  subtree: true
});
