from app.models.core import AIAnalysis, Task, TaskStatus, TaskType


def _register_and_headers(client, email: str, role: str = "USER") -> tuple[dict[str, str], str]:
    resp = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "password123", "role": role},
    )
    assert resp.status_code == 201
    data = resp.json()
    return {"Authorization": f"Bearer {data['access_token']}"}, data["user"]["id"]


def test_health_endpoints(client):
    for path in ["/", "/health", "/api/v1/health"]:
        res = client.get(path)
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "ok"
        assert body["service"] == "OmniAds Backend"


def test_auth_register_login_me_and_errors(client):
    headers, user_id = _register_and_headers(client, "alice@omniads.io")

    # Duplicate email
    dup = client.post(
        "/api/v1/auth/register",
        json={"email": "alice@omniads.io", "password": "password123"},
    )
    assert dup.status_code == 409

    # Login success
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "alice@omniads.io", "password": "password123"},
    )
    assert login.status_code == 200
    assert "access_token" in login.json()

    # Login bad password
    bad = client.post(
        "/api/v1/auth/login",
        json={"email": "alice@omniads.io", "password": "wrongpassword"},
    )
    assert bad.status_code == 401

    # Me endpoint
    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["userId"] == user_id
    assert me.json()["email"] == "alice@omniads.io"

    # Unauthenticated
    unauth = client.get("/api/v1/auth/me")
    assert unauth.status_code == 401


def test_sync_and_dashboard_endpoints(client):
    user_headers, _ = _register_and_headers(client, "user@omniads.io", role="USER")
    admin_headers, _ = _register_and_headers(client, "admin@omniads.io", role="ADMIN")

    # Non-admin blocked from sync
    forbidden = client.post("/api/v1/sync", headers=user_headers)
    assert forbidden.status_code == 403

    # Admin sync seeds campaigns, products, recommendations
    synced = client.post("/api/v1/sync", headers=admin_headers)
    assert synced.status_code == 200
    assert synced.json()["success"] is True
    assert synced.json()["stats"]["campaigns"] >= 3

    kpis = client.get("/api/v1/dashboard/kpis?period=7d", headers=user_headers)
    assert kpis.status_code == 200
    assert kpis.json()["totalCampaigns"] >= 3
    assert kpis.json()["totalInvestment"] > 0

    trends = client.get("/api/v1/dashboard/roas-trends?period=7d", headers=user_headers)
    assert trends.status_code == 200
    assert len(trends.json()["meta"]) == 7

    summary = client.get("/api/v1/dashboard/platform-summary?period=7d", headers=user_headers)
    assert summary.status_code == 200
    assert len(summary.json()) == 3

    top = client.get("/api/v1/dashboard/campaigns/top?period=7d", headers=user_headers)
    bottom = client.get("/api/v1/dashboard/campaigns/bottom?period=7d", headers=user_headers)
    assert top.status_code == 200 and len(top.json()) >= 1
    assert bottom.status_code == 200 and len(bottom.json()) >= 1

    insight = client.get("/api/v1/dashboard/insight", headers=user_headers)
    assert insight.status_code == 200
    assert "insight" in insight.json()


def test_recommendations_workflow_and_opportunities(client, db_session):
    admin_headers, admin_id = _register_and_headers(client, "lead@omniads.io", role="ADMIN")
    client.post("/api/v1/sync", headers=admin_headers)

    items = client.get("/api/v1/recommendations/action-items", headers=admin_headers)
    assert items.status_code == 200
    recs = items.json()
    assert len(recs) >= 1
    rec_id = recs[0]["id"]

    # Assign owner & update status & priority
    assigned = client.post(
        f"/api/v1/recommendations/{rec_id}/assign",
        json={"ownerId": admin_id},
        headers=admin_headers,
    )
    assert assigned.status_code == 200
    assert assigned.json()["status"] == "IN_PROGRESS"

    prio = client.put(
        f"/api/v1/recommendations/{rec_id}/priority",
        json={"priority": "P1"},
        headers=admin_headers,
    )
    assert prio.status_code == 200
    assert prio.json()["priority"] == "P1"

    activities = client.get(f"/api/v1/recommendations/{rec_id}/activities", headers=admin_headers)
    assert activities.status_code == 200
    assert len(activities.json()) >= 1

    archived = client.post(f"/api/v1/recommendations/{rec_id}/archive", headers=admin_headers)
    assert archived.status_code == 200

    # Workflow tasks & analytics
    task = Task(type=TaskType.QA_CHECK, title="Verify ROAS lift", status=TaskStatus.TODO)
    db_session.add(task)
    db_session.commit()
    db_session.refresh(task)

    tasks_res = client.get("/api/v1/workflow/tasks", headers=admin_headers)
    assert tasks_res.status_code == 200
    assert len(tasks_res.json()) == 1

    updated_task = client.put(
        f"/api/v1/workflow/tasks/{task.id}",
        json={"status": "DONE"},
        headers=admin_headers,
    )
    assert updated_task.status_code == 200
    assert updated_task.json()["status"] == "DONE"

    analytics = client.get("/api/v1/workflow/analytics", headers=admin_headers)
    assert analytics.status_code == 200
    assert analytics.json()["totalTasks"] == 1

    organic = client.get("/api/v1/opportunities/organic", headers=admin_headers)
    bundles = client.get("/api/v1/opportunities/bundles", headers=admin_headers)
    assert organic.status_code == 200 and len(organic.json()) >= 1
    assert bundles.status_code == 200 and len(bundles.json()) >= 1


def test_ai_analyses_endpoints(client, db_session):
    headers, user_id = _register_and_headers(client, "analyst@omniads.io")
    analysis = AIAnalysis(
        workspaceId=user_id,
        analysisType="INSIGHT",
        provider="ANTHROPIC",
        model="claude-3-5-sonnet-20241022",
        prompt="Analyze Q4 ROAS",
        response="Scale Meta lookalike campaigns.",
        inputSnapshot={"campaigns": 3},
        latencyMs=120,
        status="SUCCESS",
    )
    db_session.add(analysis)
    db_session.commit()
    db_session.refresh(analysis)

    listed = client.get("/api/v1/ai-analyses", headers=headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    searched = client.post(
        "/api/v1/ai-analyses/search",
        json={"query": "Meta", "analysisType": "INSIGHT"},
        headers=headers,
    )
    assert searched.status_code == 200
    assert len(searched.json()) == 1

    fb = client.post(
        f"/api/v1/ai-analyses/{analysis.id}/feedback",
        json={"rating": 5, "helpful": True, "comment": "Accurate"},
        headers=headers,
    )
    assert fb.status_code == 200
    assert fb.json()["rating"] == 5

    outcome = client.get(f"/api/v1/ai-analyses/{analysis.id}/outcome", headers=headers)
    assert outcome.status_code == 200
    assert outcome.json() == []


def test_feature_crud_routes(client):
    for prefix in ["/api/v1/budget-scenarios", "/api/v1/ai-agents", "/budget-rebalancer"]:
        created = client.post(prefix, json={"name": "Test Item", "config": {"threshold": 2.5}})
        assert created.status_code == 201
        item_id = created.json()["id"]

        listed = client.get(prefix)
        assert listed.status_code == 200
        assert any(i["id"] == item_id for i in listed.json())

        fetched = client.get(f"{prefix}/{item_id}")
        assert fetched.status_code == 200
        assert fetched.json()["name"] == "Test Item"

        updated = client.patch(f"{prefix}/{item_id}", json={"name": "Updated Item"})
        assert updated.status_code == 200
        assert updated.json()["name"] == "Updated Item"

        deleted = client.delete(f"{prefix}/{item_id}")
        assert deleted.status_code == 200
        assert deleted.json()["success"] is True
