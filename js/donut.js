// Load and process CSV data
d3.csv("data/question3- donut charts2.csv", d3.autoType).then(data => {

    // === Group locations ===
    data.forEach(d => {
        if (["Outer Regional Australia", "Remote Australia", "Very Remote Australia"].includes(d.LOCATION)) {
            d.LOCATION_GROUPED = "Other";
        } else if (d.LOCATION === "Major Cities of Australia") {
            d.LOCATION_GROUPED = "Major cities";
        } else if (d.LOCATION === "Inner Regional Australia") {
            d.LOCATION_GROUPED = "Inner regional";
        } else if (d.LOCATION === "All regions" || d.LOCATION === "All") {
            d.LOCATION_GROUPED = "All";
        }
    });

    // === Setup Filters ===
    const years = Array.from(new Set(data.map(d => d.YEAR))).sort((a, b) => b - a);
    const jurisdictions = Array.from(new Set(data.map(d => d.JURISDICTION))).sort();
    let uniqueLocations = Array.from(new Set(data.map(d => d.LOCATION_GROUPED))).sort();
    uniqueLocations = uniqueLocations.filter(v => v !== "All");
    uniqueLocations.unshift("All");

    function populateDropdown(selectId, values, prependAll = false) {
        const dropdown = d3.select(selectId);
        dropdown.selectAll("option").remove();
        if (prependAll) dropdown.append("option").text("All").attr("value", "All");
        values.forEach(v => {
            if (v === "All" && prependAll) return;
            dropdown.append("option").text(v).attr("value", v);
        });
        dropdown.property("value", "All");
    }

    populateDropdown("#yearFilter", years, true);
    populateDropdown("#jurisdictionFilter", jurisdictions, true);
    populateDropdown("#locationDropdown", uniqueLocations, false);

    d3.selectAll("#yearFilter, #jurisdictionFilter, #locationDropdown").on("change", updateChart);

    // === SVG SETUP ===
    const width = 1300;
    const height = 500;

    // Add No Data Container
    d3.select("#donut").append("div").attr("class", "chart-summary");

    const svg = d3.select("#donut")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("preserveAspectRatio", "xMidYMid meet");

    const g = svg.append("g");

    // Tooltip
    const tooltip = d3.select("body").append("div")
        .attr("class", "donut-tooltip")
        .style("opacity", 0);

    const colorScale = d3.scaleOrdinal()
        .domain(["Camera issued fines", "Police issued fines"])
        .range(["#75485E", "#4A90E2"]);

    const arc = d3.arc()
        .innerRadius(70) 
        .outerRadius(160)
        .padAngle(0.02)
        .cornerRadius(3);

    // Arc for Labels
    const labelArc = d3.arc()
        .innerRadius(120)
        .outerRadius(120);

    const pie = d3.pie()
        .sort(null)
        .value(d => d.percent); 

    updateChart();

    function updateChart() {
        const selectedYear = d3.select("#yearFilter").property("value");
        const selectedJurisdiction = d3.select("#jurisdictionFilter").property("value");
        const selectedLocation = d3.select("#locationDropdown").property("value");

        const filtered = data.filter(d =>
            (selectedYear === "All" || String(d.YEAR) === selectedYear) &&
            (selectedJurisdiction === "All" || d.JURISDICTION === selectedJurisdiction) &&
            (selectedLocation === "All" || d.LOCATION_GROUPED === selectedLocation)
        );

        // Aggregate
        const finesByMethod = d3.rollup(
            filtered,
            v => d3.sum(v, d => d.FINES),
            d => d["DETECTION_METHOD"]
        );

        const tempArray = Array.from(finesByMethod, ([method, total]) => ({ method, total }));
        const totalSum = d3.sum(tempArray, d => d.total);

        const dataWithPercent = tempArray.map(d => ({
            ...d,
            percent: totalSum ? (d.total / totalSum) * 100 : 0
        }));

        const MIN_VISUAL_PERCENT = 0.5;
        const adjustedData = dataWithPercent.map(d => ({
            ...d,
            percent: (d.percent < MIN_VISUAL_PERCENT && d.percent > 0) ? MIN_VISUAL_PERCENT : d.percent
        }));

        drawDonutChart(adjustedData, filtered, selectedLocation, dataWithPercent);
    }

    function drawDonutChart(adjustedData, rawFilteredData, selectedLocation, realDataForTooltips) {

        svg.selectAll(".other-info-box, .small-info-box, .legend-group").remove();

        const noDataSelection = d3.select("#donut").selectAll(".no-data-message-div").data([null]);
        
        if (!adjustedData.length || adjustedData.every(d => d.total === 0)) {

            tooltip.style("opacity", 0);

            g.style("pointer-events", "none")
             .transition().duration(300)
             .style("opacity", 0);

            noDataSelection.join(
                enter => enter.append("div").attr("class", "no-data-message-div")
                    .style("position", "absolute").style("top", "50%").style("left", "50%")
                    .style("transform", "translate(-50%, -50%)").style("color", "#75485E")
                    .text("No data available.").transition().duration(750).style("opacity", 1),
                update => update.style("opacity", 1)
            );
            return; 
        } else {
            d3.selectAll(".no-data-message-div").remove();
            
            g.style("pointer-events", "auto")
             .transition().duration(500)
             .style("opacity", 1);
        }

        const donutCenterX = 500;
        const donutCenterY = (height / 2) - 40;
        const leftBoxX = 40;

        const rightBoxX = 720;
        const legendX = 1020;

        g.attr("transform", `translate(${donutCenterX}, ${donutCenterY})`);

        // Draw Slices
        const paths = g.selectAll("path")
            .data(pie(adjustedData), d => d.data.method);

        paths.join(
            enter => enter.append("path")
                .attr("fill", d => colorScale(d.data.method))
                .attr("d", arc)
                .style("opacity", 1),
            update => update.transition().duration(750).attrTween("d", function (a) {
                const i = d3.interpolate(this._current || a, a);
                this._current = i(0);
                return t => arc(i(t));
            })
        )
            .on("mouseover", function (event, d) {
                const real = realDataForTooltips.find(x => x.method === d.data.method);
                tooltip.style("opacity", 1)
                    .html(`<strong>${real.method}</strong><br>Fines: ${real.total.toLocaleString()}<br>Share: ${real.percent.toFixed(2)}%`);
                d3.select(this).attr("stroke", "#333").attr("stroke-width", 2);
            })
            .on("mousemove", e => tooltip.style("left", (e.pageX + 15) + "px").style("top", (e.pageY - 10) + "px"))
            .on("mouseout", function () {
                tooltip.style("opacity", 0);
                d3.select(this).attr("stroke", "none");
            });

        // Labels on Chart
        g.selectAll("text.percent")
            .data(pie(adjustedData), d => d.data.method)
            .join(
                enter => enter.append("text").attr("class", "percent")
                    .attr("text-anchor", "middle").attr("fill", "#fff")
                    .style("font-weight", "normal").style("font-size", "18px")
                    .attr("transform", d => `translate(${arc.centroid(d)})`)
                    .text(d => {
                        const real = realDataForTooltips.find(x => x.method === d.data.method);
                        // Show on slice ONLY if > 4%
                        return (real && real.percent > 4) ? real.percent.toFixed(2) + "%" : "";
                    }),
                update => update.transition().duration(750)
                    .attr("transform", d => `translate(${arc.centroid(d)})`)
                    .text(d => {
                        const real = realDataForTooltips.find(x => x.method === d.data.method);
                        return (real && real.percent > 4) ? real.percent.toFixed(2) + "%" : "";
                    })
            )
            .style("pointer-events", "none");
            g.selectAll(".center-text").remove();

        // Calculate total
        const totalFinesVal = d3.sum(realDataForTooltips, d => d.total);

        g.append("text")
            .attr("class", "center-text") 
            .attr("text-anchor", "middle")
            .attr("dy", "-0.2em")
            .style("font-size", "16px")
            .style("fill", "#888")
            .text("Total Fines");

        g.append("text")
            .attr("class", "center-text") 
            .attr("text-anchor", "middle")
            .attr("dy", "1.0em")
            .style("font-size", "24px")
            .style("font-weight", "bold")
            .style("fill", "#333")
            .text(totalFinesVal.toLocaleString());

        // LEFT BOX: Other Regions
        if (selectedLocation === "Other") {
            const breakdown = d3.rollup(rawFilteredData, v => d3.sum(v, d => d.FINES), d => d.LOCATION, d => d.DETECTION_METHOD);

            const otherBox = svg.append("g")
                .attr("class", "other-info-box")
                .attr("transform", `translate(${leftBoxX}, ${donutCenterY - 180})`);

            const bgRect = otherBox.append("rect")
                .attr("width", 280).attr("rx", 12)
                .attr("fill", "#f8f3f6").attr("stroke", "#333").attr("stroke-width", 1);

            otherBox.append("text").text("Regional Breakdown:")
                .attr("x", 20).attr("y", 30)
                .attr("font-weight", "bold").attr("font-size", "17px").attr("fill", "#75485E");

            let yOffset = 60;
            breakdown.forEach((methodsMap, loc) => {
                otherBox.append("text").text(loc)
                    .attr("x", 20).attr("y", yOffset).attr("font-weight", "bold").attr("fill", "#333");

                const totalLocFines = d3.sum(Array.from(methodsMap.values()));
                let localYOffset = yOffset + 25;

                ["Camera issued fines", "Police issued fines"].forEach(m => {
                    const total = methodsMap.get(m) || 0;
                    if (total > 0) {
                        const pct = totalLocFines ? ((total / totalLocFines) * 100).toFixed(1) : "0.0";

                        otherBox.append("text").text(`${m.split(" ")[0]} Fines: ${total.toLocaleString()}`)
                            .attr("x", 20).attr("y", localYOffset).attr("font-size", "15px").attr("fill", "#555");

                        otherBox.append("text").text(`${m.split(" ")[0]} Share: ${pct}%`)
                            .attr("x", 20).attr("y", localYOffset + 20).attr("font-size", "15px").attr("fill", "#555");

                        localYOffset += 45;
                    }
                });
                yOffset = localYOffset + 15;
            });
            bgRect.attr("height", yOffset + 10);
        }

        // RIGHT BOX: < 1%
        const trulySmall = realDataForTooltips.filter(d => d.percent < 1 && d.percent > 0);
        if (trulySmall.length > 0) {
            const smallBox = svg.append("g")
                .attr("class", "small-info-box")
                .attr("transform", `translate(${rightBoxX}, ${donutCenterY - 50})`);

            const boxHeight = 50 + trulySmall.length * 65;
            smallBox.append("rect").attr("width", 220).attr("height", boxHeight)
                .attr("rx", 12).attr("fill", "#f8f3f6").attr("stroke", "#e1a1ffff").attr("stroke-width", 2);

            smallBox.append("text").text("Low Frequency Data:")
                .attr("x", 15).attr("y", 25).attr("font-weight", "bold").attr("fill", "#000000ff");

            trulySmall.forEach((d, i) => {
                const y = 55 + (i * 60);
                smallBox.append("text").text(d.method)
                    .attr("x", 15).attr("y", y).attr("font-weight", "bold");

                smallBox.append("text").text(`Fines: ${d.total.toLocaleString()}`)
                    .attr("x", 15).attr("y", y + 20).attr("font-size", "14px").attr("fill", "#555");

                smallBox.append("text").text(`Share: ${d.percent.toFixed(2)}%`)
                    .attr("x", 15).attr("y", y + 40).attr("font-size", "14px").attr("fill", "#555");
            });
        }

        // LEGEND & SUMMARY
        const legendGroup = svg.append("g")
            .attr("class", "legend-group")
            .attr("transform", `translate(${legendX}, ${donutCenterY - 140})`);

        const legendItems = legendGroup.selectAll(".legend-item")
            .data(colorScale.domain()).join("g").attr("transform", (d, i) => `translate(0, ${i * 35})`);

        legendItems.append("rect").attr("width", 20).attr("height", 20).attr("fill", d => colorScale(d));
        legendItems.append("text").text(d => d).attr("x", 30).attr("y", 12)
            .style("font-size", "16px").style("alignment-baseline", "middle");

        const summaryY = (colorScale.domain().length * 35) + 30;
        const summaryFO = legendGroup.append("foreignObject")
            .attr("x", -10).attr("y", summaryY).attr("width", 240).attr("height", 300);

        summaryFO.append("xhtml:div").html(`
            <div class="svg-summary-box">
                <strong>📌 Chart Summary</strong>
                <p>This chart displays the proportion of fines issued via Cameras vs Police. Use the filters to analyze specific regions.</p>
                <p> Hover over segments for more details and special boxes are additional information.</p>
            </div>
        `);
    }
});