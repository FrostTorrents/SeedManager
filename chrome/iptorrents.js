// iptorrents.js

function addDownloadButtons() {
  console.log("PTS: Script started. Scanning for tables...");
  const tables = document.querySelectorAll('table');
  console.log(`PTS: Found ${tables.length} tables.`);
  
  tables.forEach((table, tableIndex) => {
    // We only want the table that has the actual torrent data.
    // The log showed it found Table 0 (some random table) and Table 1 (the correct one with Zap).
    // But it processed 0 rows for Table 1.
    // This likely means the rows in Table 1 are not direct children or querySelectorAll('tr') is catching nested stuff or header logic is skipping everything.
    
    let headerRow = null;
    const rows = Array.from(table.querySelectorAll('tr'));
    
    // Find header row
    for (let i = 0; i < rows.length; i++) {
        const text = rows[i].textContent;
        // Be very specific now that we know what it looks like from the screenshot/log
        if (text.includes('Torrent') && text.includes('Zap')) {
            headerRow = rows[i];
            console.log(`PTS: Found CONFIRMED header row in Table ${tableIndex}`);
            break;
        }
    }
    
    if (!headerRow) {
        return; 
    }
    
    console.log("PTS: Found target table", table);
    // Add "Download All" button if not exists
    // Use a unique ID based on the table's position or content to avoid duplicates
    const btnId = 'pts-download-all-btn-' + tableIndex;
    if (!document.getElementById(btnId)) {
        // Check if we are inserting into a weird spot (e.g. inside another table)
        // Only insert if the table is visible
        if (table.offsetParent === null) return;

        const container = document.createElement('div');
        container.className = 'pts-download-container';
        container.style.marginBottom = '10px';
        container.style.textAlign = 'right';
        container.style.clear = 'both'; // Ensure no float issues

        const btn = document.createElement('button');
        btn.id = btnId;
        btn.textContent = 'Download All Visible';
        btn.style.backgroundColor = '#388e3c'; // Green to match IPT
        btn.style.color = 'white';
        btn.style.border = 'none';
        btn.style.padding = '5px 10px';
        btn.style.cursor = 'pointer';
        btn.style.fontWeight = 'bold';
        btn.style.borderRadius = '3px';
        btn.style.zIndex = '9999'; // Ensure it's clickable

        btn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation(); // Stop event bubbling
            
            const links = table.querySelectorAll('.pts-dl-cell a');
            if (links.length === 0) {
                alert('No torrents found to download.');
                return;
            }
            
            if (!confirm(`Download ${links.length} torrents?`)) return;

            let delay = 0;
            links.forEach(link => {
                setTimeout(() => {
                    link.click();
                }, delay);
                delay += 500; // 500ms delay
            });
        };

        container.appendChild(btn);
        
        // Insert before the table, but ensure we don't break layout
        // If the table is inside a form or specific container, try to insert inside that container
        // or just directly before the table.
        table.parentNode.insertBefore(container, table);
    }

    // Add Header Cell if missing
    if (!headerRow.querySelector('.pts-dl-header')) {
        const th = document.createElement('th');
        th.className = 'pts-dl-header';
        th.textContent = 'DL';
        th.style.width = '40px';
        th.style.textAlign = 'center';
        // Reuse class from other headers if available to match style
        if (headerRow.children[0]) th.className += ' ' + headerRow.children[0].className;
        
        // Insert at the beginning
        headerRow.insertBefore(th, headerRow.firstElementChild);
        console.log("PTS: Header added.");
    }
    
    // Process content rows
    let processedCount = 0;
    rows.forEach((row, rowIndex) => {
        // Skip header row
        if (row === headerRow) return;
        
        // Skip if already processed
        if (row.querySelector('.pts-dl-cell')) return;
        
        // IMPORTANT: Skip rows that are inside THEAD or TFOOT, we only want TBODY rows usually
        // But some old sites don't use tbody.
        // Check if the row has the same number of cells as the header (minus our new one if added)
        // Or if it just looks like a data row.
        
        // Skip rows that are likely spacers or non-content (must have at least one td)
        if (!row.querySelector('td')) return;

        // Skip rows that are clearly not torrent rows (e.g. if they have colspan across the whole table)
        const firstTd = row.querySelector('td');
        if (firstTd && firstTd.hasAttribute('colspan') && firstTd.colSpan > 3) return;
        
        processedCount++;

        // Try to find ID
        let id = null;
        let name = null;
        
        // Strategy 0: Check row ID (Very reliable for H&R page: tr id="line12345")
        if (row.id && row.id.startsWith('line')) {
            const match = row.id.match(/line(\d+)/);
            if (match) {
                id = match[1];
            }
        }

        // Strategy 1: Link with /t/12345 (Common on H&R page) or id=
        if (!id) {
            // Check for /t/ID format
            const tLink = row.querySelector('a[href^="/t/"]');
            if (tLink) {
                const match = tLink.getAttribute('href').match(/\/t\/(\d+)/);
                if (match) {
                    id = match[1];
                    name = tLink.textContent.trim();
                }
            }

            // Check for details.php?id=ID format
            if (!id) {
                const links = row.querySelectorAll('a[href*="id="]');
                for (const link of links) {
                    const match = link.href.match(/[?&]id=(\d+)/);
                    if (match) {
                        id = match[1];
                        if (link.href.includes('details.php')) {
                            name = link.textContent.trim();
                        }
                        break; 
                    }
                }
            }
        }
        
        // Strategy 2: Form input (hidden or otherwise)
        if (!id) {
            // Check for 't' (used in Zap forms) or 'id'/'torrentid'
            const inputT = row.querySelector('input[name="t"]');
            if (inputT) {
                id = inputT.value;
            } else {
                const inputs = row.querySelectorAll('input');
                for (const input of inputs) {
                    if (input.name === 'id' || input.name === 'torrentid') {
                        id = input.value;
                        break;
                    }
                }
            }
        }

        // Strategy 3: "Zap" button usually has the ID in the onclick or href if it's not a standard form
        if (!id) {
             const html = row.innerHTML;
             const zapMatch = html.match(/zap\s*\(\s*(\d+)\s*\)/i); // Look for zap(12345)
             if (zapMatch) {
                 id = zapMatch[1];
             }
        }
        
        // Strategy 4: Regex check on the whole row HTML for ANY number that looks like an ID near a relevant keyword
        // e.g. "details.php?id=12345" or "delete_hit_and_run.php?id=12345"
        if (!id) {
            const html = row.innerHTML;
            const idMatch = html.match(/[?&]id=(\d+)/);
            if (idMatch) {
                id = idMatch[1];
            }
        }

        // Get name if missing (Fallback to text of first cell)
        if (!name) {
             const cells = row.querySelectorAll('td');
             // Usually the first cell contains the torrent name text
             for (const cell of cells) {
                 // Skip cells that are just checkboxes or empty
                 if (cell.textContent.trim().length > 0 && !cell.querySelector('input[type="checkbox"]')) {
                     name = cell.textContent.trim();
                     break;
                 }
             }
        }
        
        const cell = document.createElement('td');
        cell.className = 'pts-dl-cell';
        cell.align = 'center';
        cell.style.textAlign = 'center';
        cell.style.verticalAlign = 'middle';
        
        if (id) {
            const encodedName = encodeURIComponent(name || 'torrent');
            const url = `https://iptorrents.com/download.php/${id}/${encodedName}.torrent`;
            cell.innerHTML = `<a href="${url}" download style="color:#388e3c;font-weight:bold;text-decoration:none;font-size:1.2em;" title="Download ${id}">&#x2b07;</a>`;
        } else {
             // Fallback indicator
             // Don't show ? for the long warning text rows
             if (row.textContent.includes('This list is just a record')) {
                 cell.textContent = '';
             } else {
                 cell.textContent = '?';
                 cell.style.color = '#ccc';
                 cell.title = 'PTS: Could not find Torrent ID';
             }
        }
        
        row.insertBefore(cell, row.firstElementChild);
    });
    console.log(`PTS: Processed ${processedCount} rows in target table.`);
  });
}

// Run immediately
addDownloadButtons();

// Use MutationObserver to handle dynamic content
const observer = new MutationObserver((mutations) => {
  addDownloadButtons();
});

observer.observe(document.body, {
  childList: true,
  subtree: true
});
