d3.csv("data/question1_stackedbarchart.csv").then(function(data) {
    const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
    const paletteMonths = ["#2b8cbe","#6baed6","#bdd7e7","#bae4b3","#74c476","#31a354","#756bb1","#9e9ac8","#fdae6b","#fd8d3c","#e6550d","#a63603"];
    const monthColor = d3.scaleOrdinal().domain(months).range(paletteMonths);

    data.forEach(d => {
        d.YEAR = +d.YEAR;
        d["Sum(FINES)"] = +d["Sum(FINES)"];
        d.AGE_GROUP = (d.AGE_GROUP || "").replace(/\u00A0/g, " ").trim();
        d.Month = (d["Month (Name)"] || "").trim();
    });

    const ageSelect = d3.select("#filter2_age");
    ageSelect.selectAll("option").each(function() {
        if (this.value === "Unknown") this.remove();
    });

    const svg = d3.select("#filter2Chart");
    const width = +svg.attr("width") || 900;
    const height = +svg.attr("height") || 500;
    svg.attr("width", width).attr("height", height);

    const sideWidth = 260;
    const margin = { top: 60, right: 20, bottom: 110, left: 80 };
    const innerW = width - margin.left - margin.right - sideWidth;
    const innerH = height - margin.top - margin.bottom;

    const parent = svg.node().parentNode;
    if (parent) {
        parent.style.display = "flex";
        parent.style.alignItems = "flex-start";
    }

    let sideDiv = parent.querySelector(".filter2-side");
    if (!sideDiv) {
        sideDiv = document.createElement("div");
        sideDiv.className = "filter2-side";
        sideDiv.style.width = `${sideWidth}px`;
        sideDiv.style.marginLeft = "12px";
        sideDiv.style.fontFamily = "sans-serif";
        parent.appendChild(sideDiv);
    }

    let infoEl = sideDiv.querySelector(".filter2-info");
    if (!infoEl) {
        infoEl = document.createElement("div");
        infoEl.className = "filter2-info";
        infoEl.style.marginBottom = "12px";
        sideDiv.appendChild(infoEl);
    }

    let legendEl = sideDiv.querySelector(".filter2-legend");
    if (!legendEl) {
        legendEl = document.createElement("div");
        legendEl.className = "filter2-legend";
        sideDiv.appendChild(legendEl);
    }

    svg.selectAll("g.chart-root").remove();
    const g = svg.append("g").classed("chart-root", true).attr("transform", `translate(${margin.left},${margin.top})`);

    const tooltip = ensureTooltip();

    svg.call(zoom);

    d3.select("#filter2_age").on("change", render);
    d3.select("#filter2_year").on("change", render);

    let x, y;  // needed for zoom

    render();

    function render() {
        const availableAges = Array.from(new Set(data.map(d => d.AGE_GROUP).filter(g => g)));
        const selectedAge = d3.select("#filter2_age").property("value") || availableAges[0] || "";
        const selectedYear = +d3.select("#filter2_year").property("value") || d3.max(data, d => d.YEAR);

        const yearRows = data.filter(d => d.YEAR === selectedYear);
        const filtered = data.filter(d => d.AGE_GROUP === selectedAge && d.YEAR === selectedYear);

        const aggregated = months.map(m => ({
            Month: m,
            FINES: d3.sum(filtered.filter(d => d.Month === m), d => d["Sum(FINES)"])
        }));

        g.selectAll("*").remove();

        if (!selectedAge) {
            g.append("text")
                .attr("x", innerW / 2)
                .attr("y", innerH / 2)
                .attr("text-anchor", "middle")
                .style("font-size", "14px")
                .text("Please select an age group.");
            renderLegendAndInfo(selectedYear);
            return;
        }

        x = d3.scaleBand().domain(months).range([0, innerW]).padding(0.15);
        y = d3.scaleLinear().domain([0, 3000]).range([innerH, 0]);

        // X axis
        g.append("g")
            .attr("class", "x-axis")
            .attr("transform", `translate(0,${innerH})`)
            .call(d3.axisBottom(x))
            .selectAll("text")
            .attr("transform", "rotate(-45)")
            .style("text-anchor", "end")
            .style("font-size", "12px");

        // Y axis
        g.append("g").call(d3.axisLeft(y).ticks(30).tickValues(d3.range(0, 3100, 300)));

        // Gridlines
        g.append("g")
            .attr("class", "grid")
            .call(
                d3.axisLeft(y)
                    .ticks(30)
                    .tickValues(d3.range(0, 3100, 300))
                    .tickSize(-innerW)
                    .tickFormat("")
            )
            .selectAll("line")
            .attr("stroke", "#ccc")
            .attr("stroke-opacity", 0.5);

        // Axis labels
        g.append("text")
            .attr("x", innerW / 2)
            .attr("y", innerH + 70)
            .attr("text-anchor", "middle")
            .style("font-size", "13px")
            .text("Month");

        g.append("text")
            .attr("transform", "rotate(-90)")
            .attr("x", -innerH / 2)
            .attr("y", -55)
            .attr("text-anchor", "middle")
            .style("font-size", "13px")
            .text("Sum of fines (standardized for year)");

        // Bars
        const bars = g.selectAll(".bar")
            .data(aggregated)
            .enter()
            .append("rect")
            .attr("class", "bar")
            .attr("x", d => x(d.Month))
            .attr("y", d => y(d.FINES))
            .attr("width", x.bandwidth())
            .attr("height", d => innerH - y(d.FINES))
            .attr("fill", d => monthColor(d.Month));

        // Bar tooltip
        bars.on("mouseover", function(event, d) {
                tooltip.style("opacity", 1)
                       .html(`<strong>${d.Month}</strong><br/> <strong>Fines:</strong> ${d3.format(",")(Math.round(d.FINES))}`);
                positionTooltip(this);
            })
            .on("mousemove", function() {
                positionTooltip(this);
            })
            .on("mouseleave", () => tooltip.style("opacity", 0));

        // Month hover overlay for tooltip
        g.selectAll(".month-hover")
            .data(aggregated)
            .enter()
            .append("rect")
            .attr("class", "month-hover")
            .attr("x", d => x(d.Month))
            .attr("y", 0)
            .attr("width", x.bandwidth())
            .attr("height", innerH)
            .attr("fill", "transparent")
            .style("cursor", "pointer")
            .on("mousemove", function(event, d) {
                tooltip.style("opacity", 1)
                       .html(`<strong>${d.Month}</strong><br/> <strong>Fines:</strong> ${d3.format(",")(Math.round(d.FINES))}`);
                tooltip.style("left", (event.pageX + 12) + "px")
                       .style("top", (event.pageY + 12) + "px");
            })
            .on("mouseleave", () => tooltip.style("opacity", 0));

        // Bar labels
        g.selectAll(".bar-label")
            .data(aggregated)
            .enter()
            .append("text")
            .attr("class", "bar-label")
            .attr("x", d => x(d.Month) + x.bandwidth() / 2)
            .attr("text-anchor", "middle")
            .style("font-size", "11px")
            .style("font-weight", "500")
            .text(d => d.FINES ? d3.format(",")(Math.round(d.FINES)) : "")
            .attr("y", function(d) {
                const barTop = y(d.FINES);
                const barHeight = innerH - barTop;
                if (barHeight > 16) {
                    d3.select(this).style("fill", "#fff");
                    return barTop + 12;
                } else {
                    d3.select(this).style("fill", "#000");
                    return Math.max(12, barTop - 6);
                }
            });

        // Title
        g.append("text")
            .attr("x", innerW / 2)
            .attr("y", -30)
            .attr("text-anchor", "middle")
            .style("font-size", "18px")
            .style("font-weight", "600")
            .text(`Monthly Fines Issued to Age Group (${selectedAge}) in ${selectedYear}`);

        // Instruction
        g.append("text")
            .attr("x", innerW / 2)
            .attr("y", -10)
            .attr("text-anchor", "middle")
            .style("font-size", "12px")
            .style("opacity", 0.6)
            .text("Scroll or pinch to zoom into months");

        renderLegendAndInfo(selectedYear);

        function positionTooltip(barEl) {
            const rect = barEl.getBoundingClientRect();
            const tNode = tooltip.node();
            if (!tNode) return;
            tNode.style.display = "block";
            const tRect = tNode.getBoundingClientRect();

            let left = rect.right + window.scrollX + 8;
            if (left + tRect.width > window.scrollX + window.innerWidth - 8) {
                left = rect.left + window.scrollX - tRect.width - 8;
            }
            let top = rect.top + window.scrollY + (rect.height - tRect.height) / 2;
            top = Math.max(window.scrollY + 4, Math.min(top, window.scrollY + window.innerHeight - tRect.height - 4));
            tooltip.style("left", `${left}px`).style("top", `${top}px`);
        }
    }

    function zoom(svgElem) {
        const extent = [
            [margin.left, margin.top],
            [width - margin.right - sideWidth, height - margin.bottom]
        ];

        const zoomBehavior = d3.zoom()
            .scaleExtent([1, 8])
            .translateExtent(extent)
            .extent(extent)
            .on("zoom", zoomed);

        svgElem.call(zoomBehavior);

        function zoomed(event) {
            if (!x) return;
            const mouseX = d3.pointer(event, g.node())[0];
            const k = event.transform.k;

            const newLeft  = mouseX - (mouseX - 0) * k;
            const newRight = mouseX + (innerW - mouseX) * k;

            x.range([newLeft, newRight]);

            g.selectAll("rect.bar")
                .attr("x", d => x(d.Month))
                .attr("width", x.bandwidth());

            g.selectAll(".month-hover")
                .attr("x", d => x(d.Month))
                .attr("width", x.bandwidth());

            const bw = x.bandwidth();
            g.selectAll(".bar-label")
                .attr("x", d => x(d.Month) + bw / 2)
                .style("display", bw < 12 ? "none" : null);

            g.select(".x-axis")
                .call(d3.axisBottom(x))
                .selectAll("text")
                .attr("transform", "rotate(-45)")
                .style("text-anchor", "end")
                .style("font-size", "12px");
        }
    }

    function renderLegendAndInfo(selectedYear) {
        infoEl.innerHTML = `
            <h3 style="margin:0 0 8px 0">Monthly trend explained</h3>
            <p style="margin:0;font-size:13px;line-height:1.35">
                Monthly totals for the selected age group for ${selectedYear}.
                Y-axis is standardized across age groups for comparability.
            </p>
        `;

        legendEl.innerHTML = "<strong style='display:block;margin-bottom:8px;'>Months</strong>";
        legendEl.style.display = "flex";
        legendEl.style.gap = "12px";
        legendEl.style.alignItems = "flex-start";

        const col1 = document.createElement("div");
        const col2 = document.createElement("div");
        col1.style.display = col2.style.display = "flex";
        col1.style.flexDirection = col2.style.flexDirection = "column";
        col1.style.gap = col2.style.gap = "6px";

        months.forEach((m, i) => {
            const item = document.createElement("div");
            item.className = "legend-item";
            item.style.display = "inline-flex";
            item.style.alignItems = "center";
            item.style.gap = "8px";
            item.innerHTML = `
                <span style="width:14px;height:14px;display:inline-block;background:${monthColor(m)};border-radius:2px;"></span>
                <span style="white-space:nowrap;font-size:13px;">${m}</span>
            `;
            if (i < 6) col1.appendChild(item);
            else col2.appendChild(item);
        });

        legendEl.appendChild(col1);
        legendEl.appendChild(col2);
    }

    function ensureTooltip() {
        let t = d3.select("body").select(".tooltip");
        if (t.empty()) {
            t = d3.select("body")
                .append("div")
                .attr("class", "tooltip")
                .style("position", "absolute")
                .style("pointer-events", "none")
                .style("opacity", 0)
                .style("background", "rgba(255,255,255,0.95)")
                .style("border", "1px solid #999")
                .style("padding", "6px")
                .style("border-radius", "4px")
                .style("font-size", "12px")
                .style("color", "#000")
                .style("z-index", "99999");
        }
        return t;
    }
});
