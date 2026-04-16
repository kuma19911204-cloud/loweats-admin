// 로이츠 애플리케이션 로직 (Loweats Application Logic) - API 변경 버전

document.addEventListener('DOMContentLoaded', () => {
    const viewContainer = document.getElementById('app-view-container');
    const navLinks = document.querySelectorAll('.nav-link');
    const pageTitle = document.getElementById('page-title');
    const pageSubtitle = document.getElementById('page-subtitle');
    
    let chartInstances = [];

    const views = {
        dashboard: {
            title: '종합 대시보드',
            subtitle: '다중 플랫폼 매출, 운영 및 ROAS 요약',
            render: renderDashboard
        },
        orders: {
            title: '주문 연동',
            subtitle: '연결된 판매 채널의 실시간 주문 수집 현황',
            render: renderOrders
        },
        inventory: {
            title: '통합 재고 관리',
            subtitle: '품목별 트래킹, 안전 재고 및 선입선출 알림',
            render: renderInventory
        },
        procurement: {
            title: '발주 관리',
            subtitle: '원부자재 및 완제품 자동 재발주 시스템',
            render: renderProcurement
        },
        settlement: {
            title: '플랫폼 정산',
            subtitle: '플랫폼 수수료 및 광고비를 제외한 실제 매출액',
            render: renderSettlement
        }
    };

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            const viewKey = link.getAttribute('data-view');
            loadView(viewKey);
        });
    });

    const formatCurrency = (val) => {
        return new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW' }).format(val);
    };

    function loadView(viewKey) {
        chartInstances.forEach(chart => chart.destroy());
        chartInstances = [];
        
        viewContainer.innerHTML = '';
        
        const view = views[viewKey];
        if (view) {
            pageTitle.textContent = view.title;
            pageSubtitle.textContent = view.subtitle;
            viewContainer.innerHTML = `<div class="view-content" id="current-view">데이터를 불러오는 중입니다...</div>`;
            view.render(document.getElementById('current-view'));
        } else {
            viewContainer.innerHTML = `<div class="view-content"><h2>화면을 찾을 수 없습니다.</h2></div>`;
        }
    }

    async function renderDashboard(container) {
        try {
            const resp = await fetch('/api/dashboard');
            const { data } = await resp.json();
            
            container.innerHTML = `
                <div class="dashboard-grid">
                    <div class="glass-card col-span-3">
                        <span class="card-title text-secondary">오늘의 총 매출</span>
                        <h3 class="metric-value whitespace-nowrap">${formatCurrency(data.sales)}</h3>
                        <div><span class="metric-trend positive"><i class="ri-arrow-up-line"></i> 14.5%</span> <span class="text-secondary text-sm">어제 대비</span></div>
                    </div>
                    <div class="glass-card col-span-3">
                        <span class="card-title text-secondary">수집된 주문 건수</span>
                        <h3 class="metric-value">${data.orders_count}건</h3>
                        <div><span class="metric-trend positive"><i class="ri-arrow-up-line"></i> 8.2%</span> <span class="text-secondary text-sm">어제 대비</span></div>
                    </div>
                    <div class="glass-card col-span-3">
                        <span class="card-title text-secondary">일일 집행 광고비</span>
                        <h3 class="metric-value text-warning">${formatCurrency(data.ad_spend)}</h3>
                        <div><span class="metric-trend negative"><i class="ri-arrow-up-line"></i> 5.1%</span> <span class="text-secondary text-sm">어제 대비 (상승)</span></div>
                    </div>
                    <div class="glass-card col-span-3">
                        <span class="card-title text-secondary">평균 ROAS</span>
                        <h3 class="metric-value text-brand">${data.roas}%</h3>
                        <div><span class="metric-trend positive"><i class="ri-arrow-up-line"></i> 12%</span> <span class="text-secondary text-sm">목표 대비</span></div>
                    </div>

                    <div class="glass-card col-span-8" style="height: 400px;">
                        <div class="card-header">
                            <h3 class="card-title"><i class="ri-bar-chart-box-line"></i> 플랫폼별 주간 매출 추이</h3>
                        </div>
                        <div class="chart-container">
                            <canvas id="salesChart"></canvas>
                        </div>
                    </div>
                    
                    <div class="glass-card col-span-4" style="height: 400px;">
                        <div class="card-header">
                            <h3 class="card-title"><i class="ri-pie-chart-line"></i> 판매 채널별 비중</h3>
                        </div>
                        <div class="chart-container">
                            <canvas id="channelChart"></canvas>
                        </div>
                    </div>

                    <div class="glass-card col-span-6">
                        <div class="card-header">
                            <h3 class="card-title"><i class="ri-advertisement-line"></i> 방금 백엔드 연동 완료! 데이터 로드 성공</h3>
                        </div>
                        <p class="text-secondary">Express + SQLite 백엔드 서버에서 데이터를 안정적으로 가져오고 있습니다.</p>
                    </div>
                </div>
            `;
            initDashboardCharts();
        } catch(e) {
            container.innerHTML = `<h3 class="text-danger">백엔드 서버 3000번 포트에 연결할 수 없습니다. 서버를 켜주세요!</h3>`;
        }
    }

    async function renderOrders(container) {
        try {
            const resp = await fetch('/api/orders');
            const { data } = await resp.json();
            
            let tbody = data.map(o => `
                <tr>
                    <td>${o.order_id}</td>
                    <td><span class="badge ${o.channel.includes('loweats.kr') ? 'badge-outline-primary' : 'badge-outline-success'}"><a href="https://loweats.kr/" target="_blank" style="color: inherit; text-decoration: none;">${o.channel}</a></span></td>
                    <td><strong>${o.customer_name}</strong></td>
                    <td>${o.products}</td>
                    <td>${formatCurrency(o.total_price)}</td>
                    <td><span class="badge badge-outline-warning">${o.status}</span></td>
                </tr>
            `).join('');

            container.innerHTML = `
                <div class="glass-card">
                    <div class="card-header">
                        <h3 class="card-title"><i class="ri-download-cloud-2-line"></i> 백엔드(DB)에서 가져온 주문</h3>
                        <div style="display: flex; gap: 10px;">
                            <button class="btn btn-outline" onclick="window.location.href='/api/wms/ezstorage/export'"><i class="ri-file-excel-line text-brand"></i> 이지스토리지 발주생성</button>
                            <button class="btn btn-outline"><i class="ri-refresh-line"></i> 새로고침</button>
                            <button class="btn btn-primary"><i class="ri-truck-line"></i> 일괄 출고</button>
                        </div>
                    </div>
                    <div class="data-table-wrapper">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>주문 번호</th>
                                    <th>채널</th>
                                    <th>고객명</th>
                                    <th>주문 상품</th>
                                    <th>금액</th>
                                    <th>상태</th>
                                </tr>
                            </thead>
                            <tbody>${tbody}</tbody>
                        </table>
                    </div>
                </div>
            `;
        } catch(e) {
            container.innerHTML = `<h3 class="text-danger">서버 연결 오류 : api/orders</h3>`;
        }
    }

    async function renderInventory(container) {
        try {
            const resp = await fetch('/api/inventory');
            const { data } = await resp.json();
            
            let tbody = data.map(i => `
                <tr>
                    <td><strong>${i.sku_name}</strong></td>
                    <td>${i.category}</td>
                    <td class="${i.total_stock < i.safety_stock ? 'text-danger font-bold': ''}">${i.total_stock}</td>
                    <td>${i.safety_stock}</td>
                    <td><span class="${i.alert_message !== '양호' && i.alert_message !== '-' ? 'text-danger font-bold': 'text-secondary'}">${i.alert_message}</span></td>
                </tr>
            `).join('');

            container.innerHTML = `
                <div class="glass-card">
                    <div class="card-header" style="justify-content: space-between;">
                        <h3 class="card-title"><i class="ri-stack-line"></i> 통합 백엔드 연동 재고</h3>
                        <div style="display: flex; gap: 10px;">
                            <button class="btn btn-outline text-brand" onclick="window.syncEzstorageInventory(this)"><i class="ri-refresh-line"></i> 딜핏(3PL) 실시간 동기화</button>
                            <button class="btn btn-primary"><i class="ri-add-line"></i> 품목 추가</button>
                        </div>
                    </div>
                    <div class="data-table-wrapper">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>품목명 (SKU)</th>
                                    <th>카테고리</th>
                                    <th>총 재고량</th>
                                    <th>안전 재고 기준</th>
                                    <th>상태 알림</th>
                                </tr>
                            </thead>
                            <tbody>${tbody}</tbody>
                        </table>
                    </div>
                </div>
            `;
        } catch(e) {
            container.innerHTML = `<h3 class="text-danger">서버 연결 오류 : api/inventory</h3>`;
        }
    }

    function renderProcurement(container) {
        container.innerHTML = `<div class="glass-card"><h2 class="text-warning">미구현 (안전 재고 수식을 기반으로 추후 추가 가능)</h2></div>`;
    }

    function renderSettlement(container) {
        container.innerHTML = `<div class="glass-card"><h2 class="text-secondary">정산 모듈 준비 중</h2></div>`;
    }

    function initDashboardCharts() {
        if (typeof Chart === 'undefined') return;
        Chart.defaults.color = '#94a3b8';
        Chart.defaults.font.family = "'Inter', sans-serif";
        const salesCtx = document.getElementById('salesChart');
        const channelCtx = document.getElementById('channelChart');
        if(salesCtx && channelCtx) {
            const salesChart = new Chart(salesCtx, {
                type: 'line',
                data: {
                    labels: ['월', '화', '수', '목', '금', '토', '일'],
                    datasets: [{
                        label: '매출', data: [2100000, 2400000, 2200000, 2800000, 3100000, 4500000, 4250000],
                        borderColor: '#6366f1', backgroundColor: 'rgba(99, 102, 241, 0.1)', borderWidth: 3, fill: true, tension: 0.4
                    }]
                },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
            });
            const channelChart = new Chart(channelCtx, {
                type: 'doughnut',
                data: {
                    labels: ['네이버', '쿠팡', '로우이츠(loweats.kr)'],
                    datasets: [{ data: [45, 30, 25], backgroundColor: ['#03c75a', '#cb1400', '#6366f1'], borderWidth: 0 }]
                },
                options: { responsive: true, maintainAspectRatio: false, cutout: '75%', plugins: { legend: { position: 'bottom' } } }
            });
            chartInstances.push(salesChart, channelChart);
        }
    }

    window.syncEzstorageInventory = async function(btn) {
        btn.innerHTML = `<i class="ri-loader-4-line ri-spin"></i> 딜핏 연결중...`;
        btn.disabled = true;
        try {
            const resp = await fetch('/api/wms/ezstorage/inventory');
            const data = await resp.json();
            if (!data.synced) {
                alert(data.message);
            } else {
                alert("재고 수량이 업데이트되었습니다!");
                loadView('inventory');
            }
        } catch(e) {
            alert("서버 연결에 실패했습니다.");
        } finally {
            btn.innerHTML = `<i class="ri-refresh-line"></i> 딜핏(3PL) 실시간 동기화`;
            btn.disabled = false;
        }
    };

    loadView('dashboard');
});
