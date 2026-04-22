// stackedBar.js
d3.csv("data/question1_stackedbarchart.csv").then(function(data) {
    data.forEach(d => {
        d.YEAR = +d.YEAR;
        d["Sum(FINES)"] = +d["Sum(FINES)"];
        d.AGE_GROUP = (d.AGE_GROUP || "").trim();
        d["Month (Name)"] = (d["Month (Name)"] || "").trim();
    });

    const container = d3.select("#stacked-bar-container");
    container.html(""); // clear existing SVG for wrapping

    const outer = container.append("div")
        .attr("class", "chart-container");

    const chartArea = outer.append("div")
        .attr("class", "chart-area");

    const svg = chartArea.append("svg")
        .attr("id", "stackedBarChart")
        .attr("width", 900)
        .attr("height", 500);

    const margin = { top: 50, right: 30, bottom: 70, left: 70 },
          width = 900 - margin.left - margin.right,
          height = 500 - margin.top - margin.bottom;

    const g = svg.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const sidePanel = outer.append("div")
        .attr("class", "filter3-side");

    sidePanel.append("h3")
        .style("margin-bottom", "8px")
        .text("Chart Information");

    sidePanel.append("div")
        .attr("class", "chart-info")
        .html(`
            <p><strong>Annual fines grouped by age range</strong></p>
            <p>This stacked bar chart visualises total fines recorded from 
            <b>2020 to 2024</b>. Each bar represents a year, and each coloured section 
            represents the total value of fines issued within a specific age group.</p>
        `);

    const legendBox = sidePanel.append("div")
        .attr("class", "chart-legend filter1-legend");

    const ageGroups = Array.from(new Set(data.map(d => d.AGE_GROUP)));
    const years = Array.from(new Set(data.map(d => d.YEAR))).sort();

    const groupedDataYear = years.map(year => {
        const row = { YEAR: year };
        ageGroups.forEach(age => {
            row[age] = data
                .filter(d => d.YEAR === year && d.AGE_GROUP === age)
                .reduce((acc, d) => acc + d["Sum(FINES)"], 0);
        });
        return row;
    });

    const x = d3.scaleBand()
        .domain(years)
        .range([0, width])
        .padding(0.25);

    const y = d3.scaleLinear()
        .domain([0, d3.max(groupedDataYear, d => d3.sum(ageGroups, key => d[key]))])
        .nice()
        .range([height, 0]);

    const color = d3.scaleOrdinal()
    .domain(ageGroups)
    .range([
        "#BAB0AC"   ,
        "#71c96bff",
        "#8ec4e8ff",
        "pink",
        "#f98de6ff",
        "#e56a6cff"
    ]);


    g.append("g")
        .attr("transform", `translate(0,${height})`)
        .call(d3.axisBottom(x));

    g.append("g")
        .call(d3.axisLeft(y));

    // Horizontal Gridlines 
    g.append("g")
        .attr("class", "grid")
        .call(
            d3.axisLeft(y)
                .ticks(6)
                .tickSize(-width)
                .tickFormat("")
        )
        .selectAll("line")
        .attr("stroke", "#ccc")
        .attr("stroke-opacity", 0.5);


    // Add axis titles
    // X axis label (Year)
    g.append("text")
        .attr("class", "axis-label x-axis-label")
        .attr("x", width / 2)
        .attr("y", height + 45)   // position below the x-axis
        .attr("text-anchor", "middle")
        .style("font-size", "13px")
        .style("font-weight", "500")
        .text("Year");

    // Y axis label (Sum of fines)
    g.append("text")
        .attr("class", "axis-label y-axis-label")
        .attr("transform", "rotate(-90)")
        .attr("x", -height / 2)
        .attr("y", -50)           // position left of the y-axis
        .attr("text-anchor", "middle")
        .style("font-size", "13px")
        .style("font-weight", "500")
        .text("Sum of fines");

    // Tooltip appended to body 
    let tooltip = d3.select("body").select(".tooltip");
    if (tooltip.empty()) {
        tooltip = d3.select("body")
            .append("div")
            .attr("class", "tooltip")
            .style("opacity", 0);
    }

    const stackedData = d3.stack()
        .keys(ageGroups)(groupedDataYear);

    g.append("g")
        .selectAll("g")
        .data(stackedData)
        .enter()
        .append("g")
        .attr("fill", d => color(d.key))
        .selectAll("rect")
        .data(d => d)
        .enter()
        .append("rect")
        .attr("x", d => x(d.data.YEAR))
        .attr("width", x.bandwidth())
        .attr("y", y(0))
        .attr("height", 0)
        .on("mouseover", function(event, d) {
            const ageGroup = d3.select(this.parentNode).datum().key;
            const fines = Math.round(d[1] - d[0]);

            tooltip.style("opacity", 1);
            tooltip.html(`
                <strong>Year:</strong> ${d.data.YEAR}<br>
                <strong>Age Group:</strong> ${ageGroup}<br>
                <strong>Fines:</strong> ${fines}
            `);
        })
        
        .on("mousemove", function(event) {
            tooltip
                .style("left", (event.pageX + 15) + "px")
                .style("top", (event.pageY - 28) + "px");
        })


        
        .on("mouseout", function() {
            tooltip.style("opacity", 0);
        })
        .transition()
        .duration(900)
        .attr("y", d => y(d[1]))
        .attr("height", d => y(d[0]) - y(d[1]));

    ageGroups.forEach(age => {
        const item = legendBox.append("div")
            .attr("class", "legend-item");

        item.append("span")
            .attr("class", "legend-swatch")
            .style("background", color(age));

        item.append("span")
            .text(age);
    });

    g.append("text")
        .attr("x", width / 2)
        .attr("y", -20)
        .attr("text-anchor", "middle")
        .style("font-size", "20px")
        .style("font-weight", "600")
        .text("Annual Fines by Age Group 2020–2024");
});