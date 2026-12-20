"use client";

import { Cpu } from "lucide-react";
import { ActionBar } from "./action-bar";
import { DemoToolbar } from "./demo-toolbar";
import { DocumentStats } from "./document-stats";
import { PluginOptionsPanel } from "./plugin-options-panel";
import { PluginPipeline } from "./plugin-pipeline";
import { PreviewPanel } from "./preview-panel";
import { usePdfDemo } from "./use-pdf-demo";

export function PdfDemo() {
  const {
    selectedPreset,
    selectedTarget,
    setSelectedTarget,
    markdown,
    setMarkdown,
    loadingSample,
    isPresetActive,
    viewMode,
    setViewMode,
    executionMode,
    setExecutionMode,
    mathEngine,
    setMathEngine,
    mermaidFormat,
    setMermaidFormat,
    enabledPlugins,
    activePluginCount,
    coverPage,
    setCoverPage,
    infoBox,
    setInfoBox,
    preferFrontmatter,
    setPreferFrontmatter,
    paper,
    setPaper,
    margin,
    setMargin,
    orientation,
    setOrientation,
    columns,
    setColumns,
    fontPreset,
    setFontPreset,
    fontSize,
    setFontSize,
    lineHeight,
    setLineHeight,
    paragraphSpacing,
    setParagraphSpacing,
    headingSpacing,
    setHeadingSpacing,
    headingFill,
    setHeadingFill,
    listSpacing,
    setListSpacing,
    autoLayoutTables,
    setAutoLayoutTables,
    autoOrientMermaid,
    setAutoOrientMermaid,
    headerFooterMode,
    setHeaderFooterMode,
    headerMarkdown,
    setHeaderMarkdown,
    footerMarkdown,
    setFooterMarkdown,
    enableIdbCache,
    setEnableIdbCache,
    pluginOptions,
    setPluginOptions,
    resetPluginOptions,
    cacheVersion,
    compiling,
    pdfBlob,
    pdfUrl,
    typstSource,
    errorMsg,
    timing,
    generatedCode,
    handleSelectPreset,
    handleTogglePlugin,
    handleEnableAll,
    handleDisableAll,
    handleReset,
    handleCompilePdf,
    handleDownloadPdf,
    authState,
    handleGitHubLogin,
    handleGitHubLogout,
  } = usePdfDemo();

  return (
    <section id="demo" className="py-20 border-y border-border/40 bg-muted/20">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20 mb-4">
            <Cpu className="w-3.5 h-3.5" />
            Interactive Playground &amp; Engine Showcase
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
            Pluggable Architecture &amp; Official Plugin Ecosystem
          </h2>
          <p className="text-muted-foreground mt-3 text-base">
            Select your compilation target, toggle our rich suite of official
            plugins, or wire custom AST transformers to export publication-ready
            vector PDF (.pdf) documents in real-time.
          </p>
        </div>

        {/* Pluggable Architecture Pipeline Selector */}
        <PluginPipeline
          enabledPlugins={enabledPlugins}
          activePluginCount={activePluginCount}
          mathEngine={mathEngine}
          mermaidFormat={mermaidFormat}
          coverPage={coverPage}
          infoBox={infoBox}
          onTogglePlugin={handleTogglePlugin}
          onSelectMathEngine={setMathEngine}
          onSelectMermaidFormat={setMermaidFormat}
          onSetAllPlugins={(enable) =>
            enable ? handleEnableAll() : handleDisableAll()
          }
          onToggleCoverPage={() => setCoverPage((v) => !v)}
          onToggleInfoBox={() => setInfoBox((v) => !v)}
        />

        <PluginOptionsPanel
          options={pluginOptions}
          enabledPlugins={enabledPlugins}
          paper={paper}
          orientation={orientation}
          margin={margin}
          columns={columns}
          autoLayoutTables={autoLayoutTables}
          autoOrientMermaid={autoOrientMermaid}
          mermaidFormat={mermaidFormat}
          coverPage={coverPage}
          infoBox={infoBox}
          onChange={setPluginOptions}
          onChangePaper={setPaper}
          onChangeOrientation={setOrientation}
          onChangeMargin={setMargin}
          onChangeColumns={setColumns}
          onToggleAutoLayoutTables={setAutoLayoutTables}
          onToggleAutoOrientMermaid={setAutoOrientMermaid}
          onChangeMermaidFormat={setMermaidFormat}
          onToggleCoverPage={() => setCoverPage((v) => !v)}
          onToggleInfoBox={() => setInfoBox((v) => !v)}
          onReset={resetPluginOptions}
        />

        {/* Main Demo Container */}
        <div className="rounded-2xl border border-border bg-card shadow-xl overflow-hidden">
          {/* Top Toolbar: Presets, ViewModes, Target Dropdown, CachePill, Reset */}
          <DemoToolbar
            selectedPreset={selectedPreset}
            isPresetActive={isPresetActive}
            loadingSample={loadingSample}
            viewMode={viewMode}
            cacheRefreshTrigger={cacheVersion}
            enableIdbCache={enableIdbCache}
            onToggleIdbCache={setEnableIdbCache}
            selectedTarget={selectedTarget}
            onSelectPreset={handleSelectPreset}
            onChangeViewMode={setViewMode}
            onSelectTarget={setSelectedTarget}
            onResetText={handleReset}
          />

          {/* Real-time Document Statistics */}
          <DocumentStats markdown={markdown} />

          {/* Tabbed Editor / PDF / Tiptap / Metadata / Typst / Code Views */}
          <PreviewPanel
            viewMode={viewMode}
            markdown={markdown}
            selectedPreset={selectedPreset}
            selectedTarget={selectedTarget}
            activePluginCount={activePluginCount}
            coverPage={coverPage}
            infoBox={infoBox}
            preferFrontmatter={preferFrontmatter}
            paper={paper}
            margin={margin}
            orientation={orientation}
            columns={columns}
            fontPreset={fontPreset}
            fontSize={fontSize}
            lineHeight={lineHeight}
            paragraphSpacing={paragraphSpacing}
            headingSpacing={headingSpacing}
            headingFill={headingFill}
            listSpacing={listSpacing}
            autoLayoutTables={autoLayoutTables}
            autoOrientMermaid={autoOrientMermaid}
            headerFooterMode={headerFooterMode}
            headerMarkdown={headerMarkdown}
            footerMarkdown={footerMarkdown}
            typstSource={typstSource}
            generatedCode={generatedCode}
            pdfUrl={pdfUrl}
            compiling={compiling}
            errorMsg={errorMsg}
            onChangeMarkdown={setMarkdown}
            onToggleCoverPage={() => setCoverPage((v) => !v)}
            onToggleInfoBox={() => setInfoBox((v) => !v)}
            onTogglePreferFrontmatter={() => setPreferFrontmatter((v) => !v)}
            onChangePaper={setPaper}
            onChangeMargin={setMargin}
            onChangeOrientation={setOrientation}
            onChangeColumns={setColumns}
            onChangeFontPreset={setFontPreset}
            onChangeFontSize={setFontSize}
            onChangeLineHeight={setLineHeight}
            onChangeParagraphSpacing={setParagraphSpacing}
            onChangeHeadingSpacing={setHeadingSpacing}
            onChangeHeadingFill={setHeadingFill}
            onChangeListSpacing={setListSpacing}
            onToggleAutoLayoutTables={setAutoLayoutTables}
            onToggleAutoOrientMermaid={setAutoOrientMermaid}
            onChangeHeaderFooterMode={setHeaderFooterMode}
            onChangeHeaderMarkdown={setHeaderMarkdown}
            onChangeFooterMarkdown={setFooterMarkdown}
            onCompilePdf={handleCompilePdf}
          />

          {/* Performance Profiling & Execution Action Bar */}
          <ActionBar
            timing={timing}
            executionMode={executionMode}
            loading={compiling}
            hasMarkdown={Boolean(markdown.trim())}
            hasPdf={Boolean(pdfBlob)}
            errorMsg={errorMsg}
            authState={authState}
            onGitHubLogin={handleGitHubLogin}
            onGitHubLogout={handleGitHubLogout}
            onSelectExecutionMode={setExecutionMode}
            onCompilePdf={handleCompilePdf}
            onDownloadPdf={handleDownloadPdf}
          />
        </div>
      </div>
    </section>
  );
}
