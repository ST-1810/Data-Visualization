(async function() {
  const raw = await d3.csv("data/question1_stackedbarchart.csv");

  // parse & normalize rows
  const data = raw.map(d => ({
    YEAR: +d.YEAR,
    JURISDICTION: (d.JURISDICTION || "").trim(),
    AGE_GROUP: (d.AGE_GROUP || "").replace(/\u00A0/g,' ').trim(),
    SUM: +d["Sum(FINES)"] || 0
  }));

  const ageOrder = ["0-16","17-25","26-39","40-64","65 and over"];
  const ageColors = {
    "0-16": "#71c96bff",
    "17-25": "#8ec4e8ff",
    "26-39": "pink",
    "40-64": "#f98de6ff",
    "65 and over": "#e56a6cff"
  };

  const svg = d3.select("#filter3Chart");
  const svgW = +svg.attr("width") || 1000;
  const svgH = +svg.attr("height") || 600;

  svg.attr("width", svgW).attr("height", svgH);

  const sideWidth = 260;
  const margin = { top: 70, right: 20, bottom: 100, left: 120 };
  const innerW = svgW - margin.left - margin.right - sideWidth;
  const innerH = svgH - margin.top - margin.bottom;

  // set parent layout
  const parent = svg.node().parentNode;
  parent.style.display = parent.style.display || "flex";
  parent.style.alignItems = parent.style.alignItems || "flex-start";

  // create side panel
  let sideDiv = parent.querySelector(".filter3-side");
  if (!sideDiv) {
    sideDiv = document.createElement("div");
    sideDiv.className = "filter3-side";
    sideDiv.style.width = `${sideWidth}px`;
    sideDiv.style.marginLeft = "12px";
    sideDiv.style.fontFamily = "sans-serif";
    parent.appendChild(sideDiv);
  }

  sideDiv.innerHTML = "";
  const infoEl = document.createElement("div");
  infoEl.className = "filter3-info";
  infoEl.style.marginBottom = "12px";
  sideDiv.appendChild(infoEl);

  const legendEl = document.createElement("div");
  legendEl.className = "filter3-legend";
  sideDiv.appendChild(legendEl);

  svg.selectAll("*").remove();
  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  // tooltip 
  function getTooltip() {
    let t = d3.select("body").select(".tooltip");
    if (t.empty()) {
      t = d3.select("body")
        .append("div")
        .attr("class", "tooltip")
        .style("opacity", 0)
        .style("position", "absolute")
        .style("pointer-events", "none")
        .style("background", "white")
        .style("padding", "6px 10px")
        .style("border", "1px solid #aaa")
        .style("border-radius", "4px")
        .style("font-size", "13px");
    }
    return t;
  }

  const tooltip = getTooltip();

  d3.select("#filter3_year").on("change", render);
  render();

  function render() {
    const year = +d3.select("#filter3_year").property("value") || d3.max(data, d => d.YEAR);
    const rows = data.filter(d => d.YEAR === year);

    const jurisdictions = Array.from(new Set(rows.map(r => r.JURISDICTION))).sort();

    const aggregated = jurisdictions.map(j => {
      const perAge = {};
      ageOrder.forEach(a =>
        perAge[a] = d3.sum(rows.filter(r => r.JURISDICTION === j && r.AGE_GROUP === a), r => r.SUM)
      );
      return { JURISDICTION: j, perAge };
    });

    const x0 = d3.scaleBand().domain(jurisdictions).range([0, innerW]).padding(0.18);
    const x1 = d3.scaleBand().domain(ageOrder).range([0, x0.bandwidth()]).padding(0.06);

    const maxVal = d3.max(aggregated.flatMap(a => ageOrder.map(k => a.perAge[k]))) || 0;

    const y = d3.scaleLinear().domain([0, maxVal]).nice().range([innerH, 0]);

    g.selectAll("*").remove();

    // axes
    g.append("g")
      .attr("transform", `translate(0,${innerH})`)
      .call(d3.axisBottom(x0))
      .selectAll("text")
      .attr("transform", "rotate(-30)")
      .style("text-anchor", "end");

    g.append("g").call(d3.axisLeft(y).ticks(6).tickFormat(d3.format(",")));

    // Add horizontal gridlines
    g.append("g")
      .attr("class", "grid")
      .call(
        d3.axisLeft(y)
          .ticks(6)
          .tickSize(-innerWidth)   // full-width lines
          .tickFormat("")          // remove numbers
      )
      .selectAll("line")
      .attr("stroke", "#ccc")
      .attr("stroke-opacity", 0.5);

    // axis labels
    g.append("text").attr("x", innerW / 2).attr("y", innerH + 60)
      .attr("text-anchor", "middle").style("font-size", "13px").text("Jurisdiction");

    g.append("text").attr("transform", "rotate(-90)")
      .attr("x", -innerH / 2).attr("y", -margin.left + 20)
      .attr("text-anchor", "middle").style("font-size", "13px")
      .text("Sum of fines");

    // title
    g.append("text")
      .attr("x", innerW / 2).attr("y", -30)
      .attr("text-anchor", "middle").style("font-size", "18px")
      .style("font-weight", "600")
      .text(`Jurisdiction fines by age group in ${year}`);

    if (aggregated.length === 0) {
      g.append("text")
        .attr("x", innerW / 2).attr("y", innerH / 2)
        .attr("text-anchor", "middle")
        .text(`No data for ${year}`);
      return;
    }

    // group for Jurisdictions
    const jurGroup = g.selectAll(".jur")
      .data(aggregated)
      .join("g")
      .attr("class", "jur")
      .attr("transform", d => `translate(${x0(d.JURISDICTION)},0)`);

    // each age bar inside jurisdiction group
    jurGroup.selectAll("rect")
      .data(d => ageOrder.map(age => ({
        age,
        value: d.perAge[age],
        jurisdiction: d.JURISDICTION
      })))
      .join("rect")
      .attr("x", d => x1(d.age))
      .attr("y", d => y(d.value))
      .attr("width", x1.bandwidth())
      .attr("height", d => innerH - y(d.value))
      .attr("fill", d => ageColors[d.age] || "#777")
      .on("mousemove", function(event, d) {

      tooltip
        .style("opacity", 1)
        .html(
          `<strong>Jurisdiction:</strong> ${d.jurisdiction}<br/>
          <strong>Age group:</strong> ${d.age}<br/>
          <strong>Fines:</strong> ${d3.format(",")(Math.round(d.value))}`
        );

      // mouse position
      const [mouseX, mouseY] = d3.pointer(event);

      // offset so tooltip doesn’t overlap cursor
      const offset = 15;

      tooltip
        .style("left", (event.pageX + offset) + "px")
        .style("top", (event.pageY + offset) + "px");
    })
    .on("mouseleave", () => tooltip.style("opacity", 0));

    // value labels
    jurGroup.selectAll(".val-label")
      .data(d => ageOrder.map(age => ({
        age,
        value: d.perAge[age],
        jurisdiction: d.JURISDICTION
      })))
      .join("text")
      .attr("class", "val-label")
      .attr("x", d => x1(d.age) + x1.bandwidth() / 2)
      .attr("y", d => y(d.value) - 6)
      .attr("text-anchor", "middle")
      .style("font-size", "11px")
      .style("fill", "#000")
      .text(d => d.value ? d3.format(",")(Math.round(d.value)) : "");

    // legend
    legendEl.innerHTML = `<strong style="display:block;margin-bottom:8px">Age groups</strong>`;
    ageOrder.forEach(a => {
      const item = document.createElement("div");
      item.className = "legend-item";
      item.style.display = "flex";
      item.style.alignItems = "center";
      item.style.gap = "8px";
      item.style.marginBottom = "6px";
      item.innerHTML =
        `<span class="legend-swatch" style="background:${ageColors[a]};"></span>
         <span style="font-size:13px;">${a}</span>`;
      legendEl.appendChild(item);
    });

    // info text
    infoEl.innerHTML = `
      <h4 style="margin:0 0 8px 0;">What this chart shows</h4>
      <p style="margin:0;font-size:13px;line-height:1.35">
        Grouped vertical bars per jurisdiction.  
        Each jurisdiction contains bars for each age group (coloured).  
        Value labels show exact fines above bars.
      </p>`;
  }
})();
