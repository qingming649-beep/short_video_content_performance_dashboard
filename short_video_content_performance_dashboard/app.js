// 主应用程序
const DashboardApp = {
    // 图表实例
    charts: {
        tagPerformance: null,
        interactionRank: null,
        completionRank: null,
        playInteraction: null
    },

    // 初始化
    init: function() {
        this.renderOverview();
        this.renderRiskAlerts();
        this.renderAnomalies();
        this.renderVideoTable();
        this.initCharts();
    },

    // 渲染概览数据
    renderOverview: function() {
        const overview = DataLogic.calculateOverview(videoData);
        
        document.getElementById('total-videos').textContent = overview.totalVideos;
        document.getElementById('total-plays').textContent = DataLogic.formatNumber(overview.totalPlays);
        document.getElementById('avg-interaction').textContent = DataLogic.formatPercent(overview.avgInteraction);
        document.getElementById('avg-completion').textContent = DataLogic.formatPercent(overview.avgCompletion);
    },

    // 渲染风险提示
    renderRiskAlerts: function() {
        const anomalies = AnomalyDetector.detectAll(videoData);
        const alerts = AnomalyDetector.generateRiskAlerts(anomalies);
        
        const container = document.getElementById('alerts-container');
        
        if (alerts.length === 0) {
            container.innerHTML = '<div class="alert-card low"><div class="alert-title">✅ 运行正常</div><div class="alert-description">未检测到异常数据</div></div>';
            return;
        }

        container.innerHTML = alerts.map(alert => `
            <div class="alert-card ${alert.severity}">
                <div class="alert-title">${this.getAlertIcon(alert.severity)} ${alert.name}</div>
                <div class="alert-description">${alert.description}</div>
                <div class="alert-meta">涉及 ${alert.count} 个${alert.type === 'tag_poor_performance' ? '标签' : '视频'}</div>
            </div>
        `).join('');
    },

    // 获取告警图标
    getAlertIcon: function(severity) {
        const icons = {
            high: '🔴',
            medium: '🟡',
            low: '🟢'
        };
        return icons[severity] || '⚪';
    },

    // 渲染异常详情
    renderAnomalies: function() {
        const anomalies = AnomalyDetector.detectAll(videoData);
        const container = document.getElementById('anomalies-container');
        
        const anomalyList = [
            anomalies.highPlayLowInteraction,
            anomalies.completionSuddenDrop,
            anomalies.tagPoorPerformance,
            anomalies.suspectedBotting
        ].filter(a => a.count > 0);

        if (anomalyList.length === 0) {
            container.innerHTML = '<div class="anomaly-card"><div class="anomaly-header"><div class="anomaly-type low">✅ 暂无异常数据</div></div><div class="anomaly-details">所有视频数据表现正常，未检测到异常模式。</div></div>';
            return;
        }

        container.innerHTML = anomalyList.map(anomaly => `
            <div class="anomaly-card">
                <div class="anomaly-header">
                    <div class="anomaly-type ${anomaly.severity}">
                        ${this.getAlertIcon(anomaly.severity)} ${anomaly.name}
                    </div>
                    <div class="anomaly-count">${anomaly.count} 个异常</div>
                </div>
                <div class="anomaly-details">${anomaly.description}</div>
                <div class="anomaly-videos">
                    ${this.renderAnomalyVideos(anomaly)}
                </div>
            </div>
        `).join('');
    },

    // 渲染异常视频列表
    renderAnomalyVideos: function(anomaly) {
        if (anomaly.type === 'tag_poor_performance') {
            return anomaly.tags.map(tag => `
                <span class="anomaly-video">
                    ${tag.tag} (${tag.videoCount}个视频，平均完播率: ${DataLogic.formatPercent(tag.avgCompletion)})
                </span>
            `).join('');
        }
        
        return anomaly.videos.slice(0, 5).map(video => `
            <span class="anomaly-video" title="${video.title}">
                ${video.title.length > 20 ? video.title.substring(0, 20) + '...' : video.title}
            </span>
        `).join('') + (anomaly.videos.length > 5 ? `<span class="anomaly-video">...还有 ${anomaly.videos.length - 5} 个</span>` : '');
    },

    // 渲染视频表格
    renderVideoTable: function() {
        const tbody = document.getElementById('video-tbody');
        
        tbody.innerHTML = videoData.map(video => {
            const interactionRate = DataLogic.calculateInteractionRate(video);
            const anomalies = this.checkVideoAnomalies(video);
            
            return `
                <tr style="${anomalies.length > 0 ? 'background-color: #fff5f5;' : ''}">
                    <td title="${video.title}">${video.title}</td>
                    <td>${video.accountName}</td>
                    <td>${video.publishTime}</td>
                    <td>${video.duration}</td>
                    <td>${DataLogic.formatNumber(video.playCount)}</td>
                    <td>${DataLogic.formatNumber(video.likeCount)}</td>
                    <td>${DataLogic.formatNumber(video.commentCount)}</td>
                    <td>${DataLogic.formatNumber(video.shareCount)}</td>
                    <td style="color: ${video.completionRate < 0.3 ? '#ef4444' : video.completionRate < 0.6 ? '#f59e0b' : '#22c55e'}">
                        ${DataLogic.formatPercent(video.completionRate)}
                    </td>
                    <td style="color: ${interactionRate < 0.01 ? '#ef4444' : interactionRate < 0.03 ? '#f59e0b' : '#22c55e'}">
                        ${DataLogic.formatPercent(interactionRate)}
                    </td>
                    <td>${video.tags.map(tag => `<span class="tag-badge">${tag}</span>`).join('')}</td>
                </tr>
            `;
        }).join('');
    },

    // 检查单个视频的异常
    checkVideoAnomalies: function(video) {
        const anomalies = [];
        const interactionRate = DataLogic.calculateInteractionRate(video);
        
        // 高播放低互动
        if (video.playCount >= 100000 && interactionRate < 0.01) {
            anomalies.push('high_play_low_interaction');
        }
        
        // 疑似刷量
        if (video.playCount >= 500000 && video.completionRate < 0.2 && interactionRate < 0.01) {
            anomalies.push('suspected_botting');
        }
        
        // 完播率低
        if (video.completionRate < 0.3) {
            anomalies.push('low_completion');
        }
        
        return anomalies;
    },

    // 初始化图表
    initCharts: function() {
        this.initTagPerformanceChart();
        this.initInteractionRankChart();
        this.initCompletionRankChart();
        this.initPlayInteractionChart();
        
        // 响应式调整
        window.addEventListener('resize', () => {
            Object.values(this.charts).forEach(chart => {
                if (chart) chart.resize();
            });
        });
    },

    // 标签视频表现分布图
    initTagPerformanceChart: function() {
        const chartDom = document.getElementById('tag-performance-chart');
        this.charts.tagPerformance = echarts.init(chartDom);
        
        const tagPerformance = DataLogic.getTagPerformance(videoData);
        
        const option = {
            tooltip: {
                trigger: 'axis',
                axisPointer: {
                    type: 'shadow'
                },
                formatter: function(params) {
                    let result = params[0].name + '<br/>';
                    params.forEach(param => {
                        result += param.marker + param.seriesName + ': ' + 
                            (param.seriesName.includes('率') ? DataLogic.formatPercent(param.value / 100) : DataLogic.formatNumber(param.value)) + '<br/>';
                    });
                    return result;
                }
            },
            legend: {
                data: ['平均播放量', '平均点赞数', '平均互动率', '平均完播率'],
                top: 0
            },
            grid: {
                left: '3%',
                right: '4%',
                bottom: '3%',
                top: '15%',
                containLabel: true
            },
            xAxis: {
                type: 'category',
                data: tagPerformance.map(t => t.tag),
                axisLabel: {
                    rotate: 30,
                    interval: 0
                }
            },
            yAxis: [
                {
                    type: 'value',
                    name: '数量',
                    position: 'left'
                },
                {
                    type: 'value',
                    name: '比率(%)',
                    position: 'right',
                    max: 100
                }
            ],
            series: [
                {
                    name: '平均播放量',
                    type: 'bar',
                    data: tagPerformance.map(t => t.avgPlays),
                    itemStyle: { color: '#667eea' }
                },
                {
                    name: '平均点赞数',
                    type: 'bar',
                    data: tagPerformance.map(t => t.avgLikes),
                    itemStyle: { color: '#764ba2' }
                },
                {
                    name: '平均互动率',
                    type: 'line',
                    yAxisIndex: 1,
                    data: tagPerformance.map(t => t.avgInteractionRate * 100),
                    itemStyle: { color: '#22c55e' },
                    smooth: true
                },
                {
                    name: '平均完播率',
                    type: 'line',
                    yAxisIndex: 1,
                    data: tagPerformance.map(t => t.avgCompletion * 100),
                    itemStyle: { color: '#f59e0b' },
                    smooth: true
                }
            ]
        };
        
        this.charts.tagPerformance.setOption(option);
    },

    // 互动率排行图
    initInteractionRankChart: function() {
        const chartDom = document.getElementById('interaction-rank-chart');
        this.charts.interactionRank = echarts.init(chartDom);
        
        const interactionRank = DataLogic.getInteractionRank(videoData, 10);
        
        const option = {
            tooltip: {
                trigger: 'axis',
                axisPointer: {
                    type: 'shadow'
                },
                formatter: function(params) {
                    const video = interactionRank[params[0].dataIndex];
                    return `${video.title}<br/>` +
                           `互动率: ${DataLogic.formatPercent(video.interactionRate)}<br/>` +
                           `播放量: ${DataLogic.formatNumber(video.playCount)}<br/>` +
                           `账号: ${video.accountName}`;
                }
            },
            grid: {
                left: '3%',
                right: '4%',
                bottom: '3%',
                top: '10%',
                containLabel: true
            },
            xAxis: {
                type: 'value',
                name: '互动率(%)',
                max: function(value) {
                    return Math.ceil(value.max * 1.2);
                }
            },
            yAxis: {
                type: 'category',
                data: interactionRank.map(v => v.title.length > 15 ? v.title.substring(0, 15) + '...' : v.title).reverse(),
                axisLabel: {
                    interval: 0
                }
            },
            series: [
                {
                    name: '互动率',
                    type: 'bar',
                    data: interactionRank.map(v => v.interactionRate * 100).reverse(),
                    itemStyle: {
                        color: function(params) {
                            const value = params.value;
                            if (value >= 10) return '#22c55e';
                            if (value >= 5) return '#84cc16';
                            if (value >= 3) return '#f59e0b';
                            return '#ef4444';
                        }
                    },
                    label: {
                        show: true,
                        position: 'right',
                        formatter: '{c}%'
                    }
                }
            ]
        };
        
        this.charts.interactionRank.setOption(option);
    },

    // 完播率排行图
    initCompletionRankChart: function() {
        const chartDom = document.getElementById('completion-rank-chart');
        this.charts.completionRank = echarts.init(chartDom);
        
        const completionRank = DataLogic.getCompletionRank(videoData, 10);
        
        const option = {
            tooltip: {
                trigger: 'axis',
                axisPointer: {
                    type: 'shadow'
                },
                formatter: function(params) {
                    const video = completionRank[params[0].dataIndex];
                    return `${video.title}<br/>` +
                           `完播率: ${DataLogic.formatPercent(video.completionRate)}<br/>` +
                           `播放量: ${DataLogic.formatNumber(video.playCount)}<br/>` +
                           `视频时长: ${video.duration}`;
                }
            },
            grid: {
                left: '3%',
                right: '4%',
                bottom: '3%',
                top: '10%',
                containLabel: true
            },
            xAxis: {
                type: 'value',
                name: '完播率(%)',
                max: 100
            },
            yAxis: {
                type: 'category',
                data: completionRank.map(v => v.title.length > 15 ? v.title.substring(0, 15) + '...' : v.title).reverse(),
                axisLabel: {
                    interval: 0
                }
            },
            series: [
                {
                    name: '完播率',
                    type: 'bar',
                    data: completionRank.map(v => v.completionRate * 100).reverse(),
                    itemStyle: {
                        color: function(params) {
                            const value = params.value;
                            if (value >= 80) return '#22c55e';
                            if (value >= 60) return '#84cc16';
                            if (value >= 40) return '#f59e0b';
                            return '#ef4444';
                        }
                    },
                    label: {
                        show: true,
                        position: 'right',
                        formatter: '{c}%'
                    }
                }
            ]
        };
        
        this.charts.completionRank.setOption(option);
    },

    // 播放量与互动率关系图
    initPlayInteractionChart: function() {
        const chartDom = document.getElementById('play-interaction-chart');
        this.charts.playInteraction = echarts.init(chartDom);
        
        const playInteractionData = DataLogic.getPlayInteractionData(videoData);
        
        // 计算边界值用于识别异常
        const plays = playInteractionData.map(d => d.plays);
        const interactionRates = playInteractionData.map(d => d.interactionRate);
        
        const avgPlays = plays.reduce((a, b) => a + b, 0) / plays.length;
        const avgInteraction = interactionRates.reduce((a, b) => a + b, 0) / interactionRates.length;
        
        // 标记异常点（高播放低互动）
        const scatterData = playInteractionData.map(d => ({
            value: [d.plays, d.interactionRate * 100],
            name: d.title,
            tags: d.tags,
            account: d.account,
            isAnomaly: d.plays > avgPlays && d.interactionRate < avgInteraction * 0.3
        }));

        const option = {
            tooltip: {
                trigger: 'item',
                formatter: function(params) {
                    const data = params.data;
                    return `${data.name}<br/>` +
                           `播放量: ${DataLogic.formatNumber(data.value[0])}<br/>` +
                           `互动率: ${data.value[1].toFixed(2)}%<br/>` +
                           `账号: ${data.account}<br/>` +
                           `标签: ${data.tags}<br/>` +
                           (data.isAnomaly ? '<span style="color: #ef4444;">⚠️ 疑似异常</span>' : '');
                }
            },
            grid: {
                left: '3%',
                right: '4%',
                bottom: '3%',
                top: '10%',
                containLabel: true
            },
            xAxis: {
                type: 'value',
                name: '播放量',
                axisLabel: {
                    formatter: function(value) {
                        return DataLogic.formatNumber(value);
                    }
                },
                splitLine: {
                    lineStyle: {
                        type: 'dashed'
                    }
                }
            },
            yAxis: {
                type: 'value',
                name: '互动率(%)',
                max: function(value) {
                    return Math.ceil(value.max * 1.2);
                },
                splitLine: {
                    lineStyle: {
                        type: 'dashed'
                    }
                }
            },
            series: [
                {
                    name: '视频',
                    type: 'scatter',
                    symbolSize: function(data) {
                        // 根据播放量调整点的大小
                        const size = Math.max(10, Math.min(30, Math.log10(data[0]) * 5));
                        return size;
                    },
                    data: scatterData,
                    itemStyle: {
                        color: function(params) {
                            if (params.data.isAnomaly) {
                                return '#ef4444';
                            }
                            return '#667eea';
                        }
                    },
                    markLine: {
                        silent: true,
                        lineStyle: {
                            type: 'dashed',
                            color: '#999'
                        },
                        data: [
                            { xAxis: avgPlays, name: '平均播放量' },
                            { yAxis: avgInteraction * 100, name: '平均互动率' }
                        ],
                        label: {
                            formatter: '{b}'
                        }
                    }
                }
            ]
        };
        
        this.charts.playInteraction.setOption(option);
    }
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    DashboardApp.init();
});
