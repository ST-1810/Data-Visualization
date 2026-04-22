d3.csv("data/question1_stackedbarchart.csv").then(function(data) {
    // helpers & palette 
    const paletteAge = {
        "0-16": "#71c96bff",
        "17-25": "#8ec4e8ff",
        "26-39": "pink",
        "40-64": "#f98de6ff",
        "65 and over": "#e56a6cff"
    };

    // Clean data
    data.forEach(d => {
        d.YEAR = +d.YEAR;
        d["Sum(FINES)"] = +d["Sum(FINES)"];
        d.AGE_GROUP = (d.AGE_GROUP || "").replace(/\u00A0/g, " ").trim();
    });

    const svg = d3.select("#filter1Chart");
    const width = +svg.attr("width") || 900;
    const height = +svg.attr("height") || 500;
    svg.attr("width", width).attr("height", height);

    const sideWidth = 200;
    const margin = { top: 60, right: 20, bottom: 70, left: 80 };
    const innerWidth = width - margin.left - margin.right - sideWidth;
    const innerHeight = height - margin.top - margin.bottom;

    // ensure parent flexbox
    const parent = svg.node().parentNode;
    if (parent) {
        parent.style.display = "flex";
        parent.style.alignItems = "flex-start";
    }

    // create side container
    let sideDiv = parent.querySelector(".filter1-side");
    if (!sideDiv) {
        sideDiv = document.createElement("div");
        sideDiv.className = "filter1-side";
        sideDiv.style.width = `${sideWidth}px`;
        sideDiv.style.marginLeft = "12px";
        sideDiv.style.fontFamily = "sans-serif";
        parent.appendChild(sideDiv);
    }

    let infoEl = sideDiv.querySelector(".filter1-info");
    if (!infoEl) {
        infoEl = document.createElement("div");
        infoEl.className = "filter1-info";
        infoEl.style.marginBottom = "12px";
        sideDiv.appendChild(infoEl);
    }

    let legendEl = sideDiv.querySelector(".filter1-legend");
    if (!legendEl) {
        legendEl = document.createElement("div");
        legendEl.className = "filter1-legend";
        sideDiv.appendChild(legendEl);
    }

    svg.selectAll("g.chart-root").remove();
    const chartG = svg.append("g").classed("chart-root", true)
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const tooltip = ensureTooltip();
    d3.select("#filter1_year").on("change", updateChart);

    function updateChart() {
        const selectedYear = +d3.select("#filter1_year").property("value");
        const filtered = data.filter(d => d.YEAR === selectedYear);

        const ageGroups = Array.from(new Set(filtered.map(d => d.AGE_GROUP).filter(g => g)));
        const standardOrder = ["0-16", "17-25", "26-39", "40-64", "65 and over"];
        const finalAgeGroups = standardOrder.filter(g => ageGroups.includes(g));

        const aggregated = finalAgeGroups.map(age => ({
            AGE_GROUP: age,
            FINES: d3.sum(filtered.filter(d => d.AGE_GROUP === age), d => d["Sum(FINES)"])
        }));

        // clear old
        chartG.selectAll("*").remove();

        // scales
        const x = d3.scaleBand().domain(finalAgeGroups).range([0, innerWidth]).padding(0.3);
        const y = d3.scaleLinear().domain([0, d3.max(aggregated, d => d.FINES) || 0]).nice().range([innerHeight, 0]);

        // axes
        chartG.append("g")
            .attr("transform", `translate(0,${innerHeight})`)
            .call(d3.axisBottom(x));

        chartG.append("g").call(d3.axisLeft(y));

        // Horizontal Gridlines
        chartG.append("g")
            .attr("class", "grid")
            .call(
                d3.axisLeft(y)
                    .ticks(6)
                    .tickSize(-innerWidth)
                    .tickFormat("")
            )
            .selectAll("line")
            .attr("stroke", "#ccc")
            .attr("stroke-opacity", 0.5);

        // axis labels
        chartG.append("text")
            .attr("x", innerWidth / 2)
            .attr("y", innerHeight + 50)
            .attr("text-anchor", "middle")
            .style("font-size", "13px")
            .text("Age group");

        chartG.append("text")
            .attr("transform", "rotate(-90)")
            .attr("x", -innerHeight / 2)
            .attr("y", -55)
            .attr("text-anchor", "middle")
            .style("font-size", "13px")
            .text("Sum of fines");

        // BAR ANIMATION
        const bars = chartG.selectAll(".bar")
            .data(aggregated, d => d.AGE_GROUP);

        // start from height 0
        bars.enter()
            .append("rect")
            .attr("class", "bar")
            .attr("x", d => x(d.AGE_GROUP))
            .attr("width", x.bandwidth())
            .attr("y", innerHeight)
            .attr("height", 0)
            .attr("fill", d => paletteAge[d.AGE_GROUP])
            .style("opacity", 0)
            .on("mouseover", function(event, d) {
                tooltip.style("opacity", 1)
                    .html(`<strong>Age Group:</strong> ${d.AGE_GROUP}<br/> <strong>Fines:</strong> ${d3.format(",")(Math.round(d.FINES))}`);
                positionTooltip(this);
            })
            .on("mousemove", function() { positionTooltip(this); })
            .on("mouseleave", () => tooltip.style("opacity", 0))
            .transition()
            .duration(900)
            .ease(d3.easeCubicOut)
            .style("opacity", 1)
            .attr("y", d => y(d.FINES))
            .attr("height", d => innerHeight - y(d.FINES));

        // UPDATE
        bars.transition()
            .duration(900)
            .ease(d3.easeCubicOut)
            .attr("x", d => x(d.AGE_GROUP))
            .attr("width", x.bandwidth())
            .attr("y", d => y(d.FINES))
            .attr("height", d => innerHeight - y(d.FINES));

        // EXIT
        bars.exit()
            .transition()
            .duration(500)
            .attr("y", innerHeight)
            .attr("height", 0)
            .style("opacity", 0)
            .remove();

        // LABEL ANIMATION (Fade + Slide Up)
        const labels = chartG.selectAll(".bar-label")
            .data(aggregated, d => d.AGE_GROUP);

        // ENTER
        labels.enter()
            .append("text")
            .attr("class", "bar-label")
            .attr("x", d => x(d.AGE_GROUP) + x.bandwidth() / 2)
            .attr("y", innerHeight - 5)        // start slightly below
            .attr("opacity", 0)                // fade from 0
            .attr("text-anchor", "middle")
            .style("font-size", "12px")
            .style("font-weight", "500")
            .text(d => d3.format(",")(Math.round(d.FINES)))
            .transition()
            .duration(900)
            .ease(d3.easeCubicOut)
            .attr("y", d => y(d.FINES) - 6)    // slide up
            .attr("opacity", 1);

        // UPDATE
        labels.transition()
            .duration(900)
            .ease(d3.easeCubicOut)
            .attr("x", d => x(d.AGE_GROUP) + x.bandwidth() / 2)
            .attr("y", d => y(d.FINES) - 6)
            .text(d => d3.format(",")(Math.round(d.FINES)))
            .attr("opacity", 1);

        // EXIT
        labels.exit()
            .transition()
            .duration(500)
            .attr("opacity", 0)
            .attr("y", innerHeight)
            .remove();

        // title
        chartG.append("text")
            .attr("x", innerWidth / 2)
            .attr("y", -30)
            .attr("text-anchor", "middle")
            .style("font-size", "18px")
            .style("font-weight", "600")
            .text(`Total Number of Fines Issued by Age Group — ${selectedYear}`);

        // info text
        infoEl.innerHTML = `
            <h3 style="margin:0 0 8px 0">What this chart shows</h3>
            <p style="margin:0;font-size:13px;line-height:1.35">
                Compare the total number of fines issued per age group in ${selectedYear}.
                Bars are color-coded consistently across filters.
            </p>`;

        // legend
        legendEl.innerHTML = "<strong style='display:block;margin-bottom:8px;'>Age groups</strong>";
        finalAgeGroups.forEach(g => {
            const item = document.createElement("div");
            item.className = "legend-item";
            item.style.display = "flex";
            item.style.alignItems = "center";
            item.style.gap = "8px";
            item.style.marginBottom = "6px";
            item.innerHTML = `
                <span style="width:14px;height:14px;display:inline-block;background:${paletteAge[g]};border-radius:2px;"></span>
                <span style="font-size:13px;">${g}</span>`;
            legendEl.appendChild(item);
        });
    }

    updateChart();

    // tooltip creator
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

    // tooltip position helper
    function positionTooltip(barEl) {
        const rect = barEl.getBoundingClientRect();
        const tooltipNode = tooltip.node();
        if (!tooltipNode) return;

        const tWidth = tooltipNode.offsetWidth;
        const tHeight = tooltipNode.offsetHeight;

        let left = rect.right + window.scrollX + 10;
        if (left + tWidth > window.scrollX + window.innerWidth - 10) {
            left = rect.left + window.scrollX - tWidth - 10;
        }

        let top = rect.top + window.scrollY + rect.height / 2 - tHeight / 2;

        const minY = window.scrollY + 5;
        const maxY = window.scrollY + window.innerHeight - tHeight - 5;
        top = Math.max(minY, Math.min(top, maxY));

        tooltip.style("left", `${left}px`).style("top", `${top}px`);
    }
});
