
function addTorrentLeechButtons() {
    console.log("PTS: TL Script started.");
    
    // TL usually has a table with class "table" or similar.
    const tables = document.querySelectorAll('table');
    
    tables.forEach((table, tableIndex) => {
        // Find header row
        let headerRow = null;
        const rows = Array.from(table.querySelectorAll('tr'));
        
        for (let i = 0; i < rows.length; i++) {
            const text = rows[i].textContent;
            // Standard browse page: Name, Size, Leechers
            if (text.includes('Name') && (text.includes('Size') || text.includes('Leechers'))) {
                headerRow = rows[i];
                break;
            }
            // H&R page: Torrent, Downloaded, Seeding Time
            if (text.includes('Torrent') && text.includes('Seeding Time')) {
                headerRow = rows[i];
                break;
            }
        }
        
        if (!headerRow) return;
        
        console.log(`PTS: Found target table ${tableIndex}`);

        // Add "Download All" button if not exists
        if (!document.getElementById('pts-tl-download-all-' + tableIndex)) {
            const container = document.createElement('div');
            container.style.marginBottom = '10px';
            container.style.textAlign = 'right';
            
            const btn = document.createElement('button');
            btn.id = 'pts-tl-download-all-' + tableIndex;
            btn.textContent = 'Download All Visible';
            btn.style.backgroundColor = '#fbc02d'; // Yellowish for TL
            btn.style.color = 'black';
            btn.style.border = 'none';
            btn.style.padding = '6px 12px';
            btn.style.cursor = 'pointer';
            btn.style.fontWeight = 'bold';
            btn.style.borderRadius = '3px';
            
            btn.onclick = (e) => {
                e.preventDefault();
                const links = table.querySelectorAll('.pts-dl-cell a');
                if (links.length === 0) {
                    alert('No download links found.');
                    return;
                }
                
                if (!confirm(`Download ${links.length} torrents?`)) return;
                
                let delay = 0;
                links.forEach(link => {
                    setTimeout(() => {
                        link.click();
                    }, delay);
                    delay += 500;
                });
            };
            
            container.appendChild(btn);
            table.parentNode.insertBefore(container, table);
        }

        // Add Header Cell
        if (!headerRow.querySelector('.pts-dl-header')) {
            const th = document.createElement('th');
            th.className = 'pts-dl-header';
            th.textContent = 'DL';
            th.style.textAlign = 'center';
            th.style.width = '50px';
            // Insert at the beginning
            headerRow.insertBefore(th, headerRow.firstElementChild);
        }

        // Process rows
        rows.forEach(row => {
            if (row === headerRow) return;
            if (row.querySelector('.pts-dl-cell')) return;
            if (!row.querySelector('td')) return; // Skip non-content
            
            // Find existing download link to clone or extract ID
            // TL usually has a direct download link or a link to /download/
            let downloadUrl = null;
            
            // Search for /download/ link
            const dlLink = row.querySelector('a[href*="/download/"]');
            if (dlLink) {
                downloadUrl = dlLink.href;
            } else {
                // H&R Page Logic:
                // User provided structure: 
                // Page: /profile/User/hnr
                // Torrent Page: /torrent/ID
                // Download Link: /download/ID/Name.torrent
                
                let id = null;
                let name = null;

                // Strategy 1: Check onclick attribute (Common on H&R page based on debug HTML)
                // HTML: <td ... onclick="window.location='/torrent/241429942'" ...>Name</td>
                const clickCell = row.querySelector('td[onclick*="/torrent/"]');
                if (clickCell) {
                    const match = clickCell.getAttribute('onclick').match(/\/torrent\/(\d+)/);
                    if (match) {
                        id = match[1];
                        name = clickCell.textContent.trim();
                    }
                }
                
                // Strategy 2: Check buttons (Zap/Clear buttons have ID)
                // HTML: <button id="241429942" ...>
                if (!id) {
                     const btn = row.querySelector('button[id]');
                     if (btn && !isNaN(btn.id)) {
                         id = btn.id;
                         // Try to find name in the first cell if we found ID via button
                         const firstCell = row.querySelector('td');
                         if (firstCell) name = firstCell.textContent.trim();
                     }
                }

                // Strategy 3: Standard link check (fallback)
                if (!id) {
                    const torrentLink = row.querySelector('a[href*="/torrent/"]');
                    if (torrentLink) {
                       const match = torrentLink.href.match(/\/torrent\/(\d+)/);
                       if (match) {
                           id = match[1];
                           name = torrentLink.textContent.trim();
                           if (torrentLink.title) name = torrentLink.title;
                       }
                    }
                }

                if (id && name) {
                    // Clean up name: 
                    // 1. Remove [TAoE] or similar tags if they are part of the link text but not the filename? 
                    //    Actually, TL filenames usually MATCH the release name exactly.
                    //    The example HTML has: "American Dad ... - Goki)[TAoE]"
                    //    Let's assume the text content IS the release name.
                    //    However, special characters might need handling? 
                    //    TL download links are usually forgiving if the ID is right, 
                    //    BUT some sites enforce the name.
                    //    Let's try standardizing: 
                    //    - Spaces to dots? No, the example had spaces in text but dots in URL?
                    //      User example: 
                    //      Page: .../The.Orville.S01E04...
                    //      Text: "The Orville S01E04..." (Hypothetically, looking at the screenshot it was multi-line)
                    //      Wait, the HTML provided shows: "American Dad (2005) ... [TAoE]"
                    //      The ID is 241429942.
                    //      Let's trust the text content for now.
                    
                    downloadUrl = `https://www.torrentleech.org/download/${id}/${name}.torrent`;
                }
            }
            
            const cell = document.createElement('td');
            cell.className = 'pts-dl-cell';
            cell.style.textAlign = 'center';
            cell.style.verticalAlign = 'middle';
            
            if (downloadUrl) {
                cell.innerHTML = `<a href="${downloadUrl}" download style="color:#fbc02d;font-weight:bold;text-decoration:none;font-size:1.2em;" title="Download">&#x2b07;</a>`;
            } else {
                // Debugging: why no URL?
                // Log the row content to see what we are missing
                console.warn('PTS: No download URL found for this row. HTML:', row.innerHTML);
                cell.textContent = '?';
                cell.style.color = '#ccc';
            }
            
            row.insertBefore(cell, row.firstElementChild);
        });
    });
}

addTorrentLeechButtons();

// Observer
const observer = new MutationObserver((mutations) => {
    addTorrentLeechButtons();
});

observer.observe(document.body, {
    childList: true,
    subtree: true
});
