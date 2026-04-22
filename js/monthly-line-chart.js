// =======================================================
// Monthly Line + Area Chart (Filtered by Year)
// =======================================================

// Load dataset
d3.csv("data/Dataset2-MonthlyLine.csv", d3.autoType).then(data => {
    console.log("Monthly Road Fatalities data loaded", data);

    // Initialize with the most recent year
    const initialYear = d3.max(data, d => d.Year);
    drawMonthlyChart(data, initialYear);

    // Slider interaction
    d3.select("#yearSlider").on("input", function () {
        const year = +this.value;
        d3.select("#yearValue").text(year);
        updateChart(year);
    });

    // Button interactions
    d3.selectAll(".filter-btn").on("click", function () {
        const year = +d3.select(this).attr("data-year");
        d3.select("#yearSlider").property("value", year);
        d3.select("#yearValue").text(year);
        updateChart(year);
    });

    // Update function
    function updateChart(year) {
        const filtered = data.filter(d => d.Year === year);
        updateMonthlyChart(year);
    }
});

// =======================================================
// Chart Drawing Function
// =======================================================
function drawMonthlyChart(data, year) {
    const filtered = data.filter(d => d.Year === year);
    filtered.sort((a, b) => d3.ascending(a.Month_Number, b.Month_Number));

    const margin = { top: 70, right: 60, bottom: 60, left: 80 };
    const width = 1000;
    const height = 500;
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select("#monthly-line-chart")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("preserveAspectRatio", "xMidYMid meet");

    const innerChart = svg.append("g")
        .attr("transform", `translate(${margin.left}, ${margin.top})`);

    // Scales
    const allMonths = d3.range(1, 13);

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    // Prepare monthData including months with 0 fatalities
    function getMonthData(year) {
        const filtered = data.filter(d => d.Year === year);
        return allMonths.map(m => {
            const found = filtered.find(d => d.Month_Number === m);
            return found ? found : {
                Month_Number: m,
                Number_Fatalities_Sum: 0,
                Month: months[m - 1],
                Year: year
            };
        });
    }

    let monthData = getMonthData(year);

    const xScale = d3.scalePoint()
        .domain(allMonths)
        .range([0, innerWidth]);

    const yScale = d3.scaleLinear()
        .domain([0, d3.max(monthData, d => d.Number_Fatalities_Sum)]).nice()
        .range([innerHeight, 0]);

    const bottomAxis = d3.axisBottom(xScale)
        .tickFormat(d => months[d - 1]);

    const leftAxis = d3.axisLeft(yScale);
    innerChart.append("g")
        .attr("class", "axis-x")
        .attr("transform", `translate(0, ${innerHeight})`)
        .attr("font-size", "1.5em")
        .call(bottomAxis);
    innerChart.append("g").attr("class", "axis-y").call(leftAxis);

    // X-axis label
    svg.append("text")
        .attr("x", width / 2)
        .attr("y", height - 5)
        .attr("text-anchor", "middle")
        .attr("font-size", "1em")
        .text("Month");

    // Y-axis label
    svg.append("text")
        .attr("transform", `rotate(-90)`)
        .attr("x", -height / 2)
        .attr("y", 25)
        .attr("text-anchor", "middle")
        .attr("font-size", "1em")
        .text("Number of Fatalities");


    // Gradient fill for area
    const defs = svg.append("defs");
    const gradient = defs.append("linearGradient")
        .attr("id", "fatalGradient")
        .attr("x1", 0).attr("y1", 0)
        .attr("x2", 0).attr("y2", 1);
    gradient.append("stop")
        .attr("offset", "0%")
        .attr("stop-color", "#B23A48") // dark red for danger
        .attr("stop-opacity", 0.7);
    gradient.append("stop")
        .attr("offset", "100%")
        .attr("stop-color", "#F0E5DE") // fades to neutral
        .attr("stop-opacity", 0);

    // Area generator
    const areaGenerator = d3.area()
        .x(d => xScale(d.Month_Number))
        .y0(innerHeight)
        .y1(d => yScale(d.Number_Fatalities_Sum))
        .curve(d3.curveCatmullRom);

    // Line generator
    const lineGenerator = d3.line()
        .x(d => xScale(d.Month_Number))
        .y(d => yScale(d.Number_Fatalities_Sum))
        .curve(d3.curveCatmullRom);

    // Draw initial area
    innerChart.append("path")
        .datum(monthData)
        .attr("class", "area")
        .attr("fill", "url(#fatalGradient)")
        .attr("d", areaGenerator);

    // Draw line
    const path = innerChart.append("path")
        .datum(monthData)
        .attr("class", "line")
        .attr("fill", "none")
        .attr("stroke", "#75485E")
        .attr("stroke-width", 2.5)
        .attr("d", lineGenerator);

    // Animate the line drawing
    const totalLength = path.node().getTotalLength();
    path
        .attr("stroke-dasharray", `${totalLength} ${totalLength}`)
        .attr("stroke-dashoffset", totalLength)
        .transition()
        .duration(2000)
        .ease(d3.easeCubic)
        .attr("stroke-dashoffset", 0);

    // Tooltip
    const tooltip = d3.select("body")
        .append("div")
        .attr("class", "tooltip")
        .style("opacity", 0)
        .style("position", "absolute")
        .style("background", "#fff")
        .style("border", "1px solid #ccc")
        .style("padding", "6px 10px")
        .style("border-radius", "5px")
        .style("font-size", "15px");

    // Draw circles
    innerChart.selectAll("circle")
        .data(monthData, d => d.Month_Number)
        .join(
            enter => enter.append("circle"),
            update => update,
            exit => exit.remove()
        )
        .join("circle")
        .attr("r", 5)
        .attr("fill", "#75485E")
        .attr("cx", d => xScale(d.Month_Number))
        .attr("cy", d => yScale(d.Number_Fatalities_Sum))
        .on("mouseover", function (event, d) {          // ** CHANGE HERE **
            d3.select(this).transition().duration(120).attr("r", 7);   // enlarge circle

            const prev = filtered.find(p => p.Month_Number === d.Month_Number - 1);
            const change = prev
                ? ((d.Number_Fatalities_Sum - prev.Number_Fatalities_Sum) / prev.Number_Fatalities_Sum * 100).toFixed(1)
                : "N/A";

            tooltip
                .html(`
                <b>${d.Month} ${d.Year}</b><br>
                <b>Fatalities:</b> <span class="important-tooltip">${d.Number_Fatalities_Sum}</span><br>
                <b>Change:</b> ${change}% 
            `)
                .style("left", (event.pageX + 12) + "px")
                .style("top", (event.pageY - 28) + "px")
                .transition().duration(150)
                .style("opacity", 0.9);                 // fade-in
        })
        .on("mousemove", function (event, d) {           // ** ADD HERE **
            tooltip
                .style("left", (event.pageX + 12) + "px")
                .style("top", (event.pageY - 28) + "px");
        })
        .on("mouseout", function (event, d) {            // ** CHANGE HERE **
            d3.select(this)
                .transition().duration(120)
                .attr("r", 5);                          // shrink back
            tooltip.transition().duration(150).style("opacity", 0);
        });

    // Highlight max/min
    updateExtremes(innerChart, monthData, xScale, yScale);

    // Add title
    svg.append("text")
        .attr("class", "chart-title")
        .attr("x", width / 2)
        .attr("y", 30)
        .attr("text-anchor", "middle")
        .attr("font-weight", "bold")
        .text(`Currently Viewing: Monthly Road Fatalities in ${year}`);

    // Expose function for updating
    window.updateMonthlyChart = function (year) {
        const filtered = data.filter(d => d.Year === year);
        filtered.sort((a, b) => d3.ascending(a.Month_Number, b.Month_Number));

        const monthData = allMonths.map(m => {
            const found = filtered.find(d => d.Month_Number === m);
            return found ? found : {
                Month_Number: m,
                Number_Fatalities_Sum: 0,
                Month: months[m - 1],
                Year: year
            };
        });

        // Update scales
        yScale.domain([0, d3.max(monthData, d => d.Number_Fatalities_Sum)]).nice();
        svg.select(".axis-y")
            .transition().duration(1000)
            .call(d3.axisLeft(yScale));

        // Update xScale domain for the current year
        xScale.domain(monthData.map(d => d.Month_Number));

        // Update X-axis
        innerChart.select(".axis-x")
            .transition().duration(1000)
            .call(d3.axisBottom(xScale).tickFormat(d => months[d - 1]));

        // Update line and area
        svg.select(".line")
            .datum(monthData)
            .transition().duration(1000)
            .attr("d", lineGenerator);

        svg.select(".area")
            .datum(monthData)
            .transition().duration(1000)
            .attr("d", areaGenerator);

        // Update circles
        innerChart.selectAll("circle")
            .data(monthData, d => d.Month_Number)
            .transition().duration(1000)
            .attr("r", 5)
            .attr("fill", "#75485E")
            .attr("cx", d => xScale(d.Month_Number))
            .attr("cy", d => yScale(d.Number_Fatalities_Sum));

        // Update max/min markers (drawn after regular circles)
        updateExtremes(innerChart, monthData, xScale, yScale);

        // Update title
        svg.select(".chart-title")
            .transition().duration(500)
            .text(`Currently Viewing: Monthly Road Fatalities in ${year}`);
    };
}

// =======================================================
// Highlight max and min points
// =======================================================
function updateExtremes(innerChart, filtered, xScale, yScale) {
    filtered.sort((a, b) => d3.ascending(a.Month_Number, b.Month_Number));

    const maxVal = d3.max(filtered, d => d.Number_Fatalities_Sum);
    let minVal, minPoint;

    // For the most recent year, ignore months with zero fatalities that are not in the original data
    const mostRecentYear = d3.max(filtered, d => d.Year);
    const isMostRecent = filtered[0] && filtered[0].Year === mostRecentYear;
    if (isMostRecent) {
        // Only consider months with actual data (not manually added zeros)
        const actualData = filtered.filter(d => d.Number_Fatalities_Sum > 0);
        minVal = d3.min(actualData, d => d.Number_Fatalities_Sum);
        minPoint = actualData.find(d => d.Number_Fatalities_Sum === minVal);
    } else {
        minVal = d3.min(filtered, d => d.Number_Fatalities_Sum);
        minPoint = filtered.filter(d => d.Number_Fatalities_Sum != null).find(d => d.Number_Fatalities_Sum === minVal);
    }

    const maxPoint = filtered.filter(d => d.Number_Fatalities_Sum != null).find(d => d.Number_Fatalities_Sum === maxVal);
    const extremes = [maxPoint, minPoint];

    const color = d => d === maxPoint ? "#D1495B" : "#00798C";
    const label = d => d === maxPoint ? "Highest" : "Lowest";

    const tooltip = d3.select("body .tooltip");
    innerChart.selectAll(".extreme")
        .data(extremes)
        .join("circle")
        .attr("class", "extreme")
        .attr("pointer-events", "all")
        .attr("opacity", 1)
        .attr("r", 7)
        .attr("fill", color)
        .attr("cx", d => xScale(d.Month_Number))
        .attr("cy", d => yScale(d.Number_Fatalities_Sum))
        .on("mouseover", function (event, d) {
            d3.select(this).transition().duration(120).attr("r", 9);
            tooltip.transition().duration(150).style("opacity", 0.9);
            tooltip.html(`
                <b class="important-tooltip">${label(d)}</b><br>
                <b>${d.Month} ${d.Year}</b><br>
                <b>Fatalities:</b>
                <span class="important-tooltip">${d.Number_Fatalities_Sum}</span>
            `)
                .style("left", (event.pageX + 12) + "px")
                .style("top", (event.pageY - 28) + "px");
        })
        .on("mousemove", function (event) {
            tooltip
                .style("left", (event.pageX + 12) + "px")
                .style("top", (event.pageY - 28) + "px");
        })
        .on("mouseout", function (event) {
            d3.select(this).transition().duration(120).attr("r", 7);
            tooltip.transition().duration(150).style("opacity", 0);
        });

    const texts = innerChart.selectAll(".extreme-label").data(extremes);
    texts.join("text")
        .attr("class", "extreme-label")
        .attr("x", d => xScale(d.Month_Number) + 10)
        .attr("y", d => yScale(d.Number_Fatalities_Sum) - 10)
        .attr("fill", color)
        .attr("font-size", "0.9em")
        .each(function (d) {
            const labelText = `${label(d)}: ${d.Month}`;
            const x = xScale(d.Month_Number) + 10;
            const textElem = d3.select(this);
            textElem.text("");
            if (labelText === "Highest: November" && d.Year === 2024) {
                // Manually split into two lines
                ["Highest:", "November"].forEach((l, i) => {
                    textElem.append("tspan")
                        .text(l)
                        .attr("x", x)
                        .attr("dy", i === 0 ? 0 : "1.2em");
                });
            } else {
                // Default: single line
                textElem.append("tspan")
                    .text(labelText)
                    .attr("x", x)
                    .attr("dy", 0);
            }
        });
}

